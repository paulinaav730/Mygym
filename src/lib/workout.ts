"use client";

import { getState, update } from "./store";
import type {
  ActiveSession,
  AppState,
  HistoryEntry,
  SessionStatus,
  SetLog,
  Stage,
  Timer,
  TimerKind,
} from "./types";
import { dateKey, deepClone, parseRepsNumber, uid } from "./utils";

/* ---------------------------- Temporizador ---------------------------- */

/** Tiempo restante calculado desde marcas temporales (no por decrementos). */
export function timerRemaining(t: Timer, now: number = Date.now()): number {
  if (t.pausedRemainingMs !== null) return Math.max(0, t.pausedRemainingMs);
  return Math.max(0, t.endsAt - now);
}

export function timerFinished(t: Timer, now: number = Date.now()): boolean {
  return timerRemaining(t, now) <= 0;
}

function makeTimer(kind: TimerKind, label: string, sec: number, itemId?: string): Timer {
  const ms = Math.max(0, sec) * 1000;
  return {
    kind,
    label,
    durationMs: ms,
    endsAt: Date.now() + ms,
    pausedRemainingMs: null,
    alerted: false,
    itemId,
  };
}

function updateSession(fn: (a: ActiveSession, s: AppState) => ActiveSession) {
  update((s) => (s.activeSession ? { ...s, activeSession: fn(s.activeSession, s) } : s));
}

function patchTimer(fn: (t: Timer) => Timer | null) {
  updateSession((a) => (a.timer ? { ...a, timer: fn(a.timer) } : a));
}

/** Inicia un temporizador. Siempre reemplaza al anterior: nunca hay dos a la vez. */
export function startActivityTimer(label: string, sec: number, itemId: string) {
  updateSession((a) => ({ ...a, timer: makeTimer("activity", label, sec, itemId) }));
}

export function pauseTimer() {
  patchTimer((t) =>
    t.pausedRemainingMs !== null ? t : { ...t, pausedRemainingMs: timerRemaining(t) },
  );
}

export function resumeTimer() {
  patchTimer((t) =>
    t.pausedRemainingMs === null
      ? t
      : { ...t, endsAt: Date.now() + t.pausedRemainingMs, pausedRemainingMs: null },
  );
}

export function adjustTimer(deltaSec: number) {
  patchTimer((t) => {
    const delta = deltaSec * 1000;
    const remaining = timerRemaining(t);
    const nextRemaining = Math.max(0, remaining + delta);
    // Si se agrega tiempo a un temporizador terminado, vuelve a correr y a avisar.
    const alerted = nextRemaining > 0 ? false : t.alerted;
    if (t.pausedRemainingMs !== null) {
      return { ...t, pausedRemainingMs: nextRemaining, alerted };
    }
    return { ...t, endsAt: Date.now() + nextRemaining, alerted };
  });
}

/** "Finalizar descanso": lo da por terminado ya (sin aviso sonoro). */
export function finishTimerNow() {
  patchTimer((t) => ({ ...t, endsAt: Date.now(), pausedRemainingMs: null, alerted: true }));
}

export function markTimerAlerted() {
  patchTimer((t) => ({ ...t, alerted: true }));
}

export function clearTimer() {
  updateSession((a) => ({ ...a, timer: null }));
}

/* ------------------------------ Pesos ------------------------------ */

/** Series del último entrenamiento registrado de un ejercicio (con peso). */
export function lastSetsFor(s: AppState, exerciseId: string): SetLog[] | null {
  const sorted = [...s.history].sort((a, b) => b.startedAt - a.startedAt);
  for (const h of sorted) {
    const ex = h.exercises.find((e) => e.exerciseId === exerciseId);
    if (ex && ex.sets.some((st) => st.done && st.weight !== null)) {
      return ex.sets.filter((st) => st.done);
    }
  }
  return null;
}

export function lastWeightFor(s: AppState, exerciseId: string): number | null {
  const sets = lastSetsFor(s, exerciseId);
  if (!sets) return null;
  const withWeight = sets.filter((x) => x.weight !== null);
  return withWeight.length ? withWeight[withWeight.length - 1].weight : null;
}

/* ----------------------------- Sesión ----------------------------- */

export function startWorkout(routineId: string): boolean {
  const s = getState();
  if (s.activeSession) return false;
  const routine = s.routines.find((r) => r.id === routineId);
  if (!routine) return false;

  const logs: Record<string, SetLog[]> = {};
  for (const ex of routine.exercises) {
    const last = lastSetsFor(s, ex.exerciseId);
    logs[ex.id] = ex.sets.map((t, i) => {
      const prev = last ? (last[i] ?? last[last.length - 1]) : null;
      return {
        targetReps: t.reps,
        targetWeight: t.weight,
        // Sugerencia: último peso usado; si no hay, el peso objetivo. La rutina no se modifica.
        weight: prev?.weight ?? t.weight,
        reps: parseRepsNumber(t.reps),
        done: false,
        completedAt: null,
      };
    });
  }

  const session: ActiveSession = {
    id: uid(),
    routineId,
    routine: deepClone(routine),
    date: dateKey(),
    startedAt: Date.now(),
    stage: "warmup",
    warmupDone: {},
    stretchDone: {},
    exerciseIndex: 0,
    logs,
    exerciseDone: {},
    awaitingNextExercise: false,
    paused: false,
    pausedAt: null,
    pausedTotalMs: 0,
    timer: null,
  };
  update((st) => ({ ...st, activeSession: session }));
  return true;
}

export function setStage(stage: Stage) {
  updateSession((a) => ({
    ...a,
    stage,
    // El temporizador de una actividad no tiene sentido fuera de su etapa.
    timer: a.timer?.kind === "activity" ? null : a.timer,
  }));
}

export function toggleWarmup(itemId: string) {
  updateSession((a) => ({
    ...a,
    warmupDone: { ...a.warmupDone, [itemId]: !a.warmupDone[itemId] },
  }));
}

export function toggleStretch(itemId: string) {
  updateSession((a) => ({
    ...a,
    stretchDone: { ...a.stretchDone, [itemId]: !a.stretchDone[itemId] },
  }));
}

export function updateSetLog(exId: string, idx: number, patch: Partial<SetLog>) {
  updateSession((a) => ({
    ...a,
    logs: {
      ...a.logs,
      [exId]: a.logs[exId].map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    },
  }));
}

export function addExtraSet(exId: string) {
  updateSession((a) => {
    const list = a.logs[exId];
    const last = list[list.length - 1];
    const extra: SetLog = {
      targetReps: last?.targetReps ?? "",
      targetWeight: last?.targetWeight ?? null,
      weight: last?.weight ?? null,
      reps: last?.reps ?? null,
      done: false,
      completedAt: null,
    };
    return {
      ...a,
      logs: { ...a.logs, [exId]: [...list, extra] },
      exerciseDone: { ...a.exerciseDone, [exId]: false },
      awaitingNextExercise: false,
    };
  });
}

function nextPendingIndex(a: ActiveSession, done: Record<string, boolean>): number | null {
  const n = a.routine.exercises.length;
  for (let k = 1; k <= n; k++) {
    const i = (a.exerciseIndex + k) % n;
    if (!done[a.routine.exercises[i].id]) return i;
  }
  return null;
}

/** Cierra un ejercicio: arranca el descanso entre ejercicios si queda alguno pendiente. */
function closeExercise(a: ActiveSession, exId: string): ActiveSession {
  const exerciseDone = { ...a.exerciseDone, [exId]: true };
  const ex = a.routine.exercises.find((e) => e.id === exId)!;
  const next = nextPendingIndex({ ...a, exerciseDone }, exerciseDone);
  if (next === null) {
    return { ...a, exerciseDone, awaitingNextExercise: false, timer: null };
  }
  const nextName = a.routine.exercises[next];
  return {
    ...a,
    exerciseDone,
    awaitingNextExercise: true,
    timer:
      ex.restAfterExerciseSec > 0
        ? makeTimer("exercise", "Descanso entre ejercicios", ex.restAfterExerciseSec, nextName.id)
        : null,
  };
}

/* ------------------------------ Circuito ------------------------------ */

/** Ids del circuito, en el orden de la rutina. */
export function circuitIds(a: ActiveSession): string[] {
  const c = a.routine.circuit;
  if (!c) return [];
  const members = new Set(c.exerciseIds);
  return a.routine.exercises.filter((e) => members.has(e.id)).map((e) => e.id);
}

/** Índice del próximo ejercicio del circuito con series pendientes (o null). */
export function circuitNextIndex(a: ActiveSession, exId: string): number | null {
  const ids = circuitIds(a);
  const pos = ids.indexOf(exId);
  for (let k = 1; k <= ids.length; k++) {
    const id = ids[(pos + k) % ids.length];
    if ((a.logs[id] ?? []).some((l) => !l.done)) return a.routine.exercises.findIndex((e) => e.id === id);
  }
  return null;
}

export function inCircuit(a: ActiveSession, exId: string): boolean {
  return circuitIds(a).length > 1 && circuitIds(a).includes(exId);
}

/** Ronda actual (1..n) y total de rondas del circuito. */
export function circuitRound(a: ActiveSession): { round: number; total: number } {
  const ids = circuitIds(a);
  const total = Math.max(0, ...ids.map((id) => a.logs[id]?.length ?? 0));
  const done = Math.min(...ids.map((id) => a.logs[id]?.filter((l) => l.done).length ?? 0));
  return { round: Math.min(total, done + 1), total };
}

/**
 * Serie completada dentro de un circuito: pasa al siguiente ejercicio del circuito
 * con el descanso entre ejercicios, o con el descanso entre rondas al cerrar la ronda.
 * Al terminar todas las rondas, cierra el circuito con el descanso entre ejercicios normal.
 */
function advanceCircuit(a: ActiveSession, exId: string): ActiveSession {
  const c = a.routine.circuit!;
  const ids = circuitIds(a);
  const pending = (id: string) => (a.logs[id] ?? []).some((l) => !l.done);
  if (!ids.some(pending)) {
    let closed = a;
    for (const id of ids) closed = { ...closed, exerciseDone: { ...closed.exerciseDone, [id]: true } };
    return closeExercise(closed, exId);
  }
  const pos = ids.indexOf(exId);
  let nextPos = -1;
  for (let k = 1; k <= ids.length; k++) {
    const p = (pos + k) % ids.length;
    if (pending(ids[p])) {
      nextPos = p;
      break;
    }
  }
  const wrapped = nextPos <= pos;
  const sec = wrapped ? c.restAfterRoundSec : c.restBetweenExercisesSec;
  const nextIndex = a.routine.exercises.findIndex((e) => e.id === ids[nextPos]);
  return {
    ...a,
    exerciseIndex: nextIndex,
    awaitingNextExercise: false,
    timer: sec > 0 ? makeTimer("set", wrapped ? "Descanso entre rondas" : "Descanso del circuito", sec) : null,
  };
}

/** Completa una serie y aplica la regla de descansos. */
export function completeSet(exId: string, idx: number) {
  updateSession((a) => {
    const logs = a.logs[exId].map((l, i) =>
      i === idx ? { ...l, done: true, completedAt: Date.now() } : l,
    );
    let next: ActiveSession = { ...a, logs: { ...a.logs, [exId]: logs } };
    if (inCircuit(a, exId)) return advanceCircuit(next, exId);
    const remaining = logs.filter((l) => !l.done).length;
    const ex = a.routine.exercises.find((e) => e.id === exId)!;
    if (remaining > 0) {
      // Descanso entre series (nunca después de la última serie).
      next = {
        ...next,
        timer:
          ex.restBetweenSetsSec > 0
            ? makeTimer("set", "Descanso entre series", ex.restBetweenSetsSec)
            : null,
      };
    } else {
      next = closeExercise(next, exId);
    }
    return next;
  });
}

export function undoSet(exId: string, idx: number) {
  updateSession((a) => ({
    ...a,
    logs: {
      ...a.logs,
      [exId]: a.logs[exId].map((l, i) =>
        i === idx ? { ...l, done: false, completedAt: null } : l,
      ),
    },
    exerciseDone: { ...a.exerciseDone, [exId]: false },
    awaitingNextExercise: false,
  }));
}

/** Marca manualmente un ejercicio como completado (aunque falten series). */
export function markExerciseDone(exId: string) {
  updateSession((a) => closeExercise({ ...a, timer: null }, exId));
}

export function reopenExercise(exId: string) {
  updateSession((a) => ({
    ...a,
    exerciseDone: { ...a.exerciseDone, [exId]: false },
    awaitingNextExercise: false,
  }));
}

export function goToNextExercise() {
  updateSession((a) => {
    const next = nextPendingIndex(a, a.exerciseDone);
    return {
      ...a,
      exerciseIndex: next ?? a.exerciseIndex,
      awaitingNextExercise: false,
      timer: null,
    };
  });
}

export function selectExercise(index: number) {
  updateSession((a) => ({ ...a, exerciseIndex: index, awaitingNextExercise: false }));
}

export function pauseWorkout() {
  updateSession((a) => {
    if (a.paused) return a;
    const timer =
      a.timer && a.timer.pausedRemainingMs === null
        ? { ...a.timer, pausedRemainingMs: timerRemaining(a.timer) }
        : a.timer;
    return { ...a, paused: true, pausedAt: Date.now(), timer };
  });
}

export function resumeWorkout() {
  updateSession((a) => {
    if (!a.paused) return a;
    const extra = a.pausedAt ? Date.now() - a.pausedAt : 0;
    const timer =
      a.timer && a.timer.pausedRemainingMs !== null
        ? { ...a.timer, endsAt: Date.now() + a.timer.pausedRemainingMs, pausedRemainingMs: null }
        : a.timer;
    return {
      ...a,
      paused: false,
      pausedAt: null,
      pausedTotalMs: a.pausedTotalMs + extra,
      timer,
    };
  });
}

export function sessionElapsedMs(a: ActiveSession, now: number = Date.now()): number {
  const pausedNow = a.paused && a.pausedAt ? now - a.pausedAt : 0;
  return Math.max(0, now - a.startedAt - a.pausedTotalMs - pausedNow);
}

export function mainStageComplete(a: ActiveSession): boolean {
  return a.routine.exercises.every((e) => a.exerciseDone[e.id]);
}

export function finishWorkout(status: SessionStatus): HistoryEntry | null {
  const s = getState();
  const a = s.activeSession;
  if (!a) return null;
  const now = Date.now();
  const lib = new Map(s.library.map((l) => [l.id, l]));
  const entry: HistoryEntry = {
    id: a.id,
    routineId: a.routineId,
    routineName: a.routine.name,
    date: a.date,
    startedAt: a.startedAt,
    endedAt: now,
    durationSec: Math.round(sessionElapsedMs(a, now) / 1000),
    status,
    exercises: a.routine.exercises.map((ex) => {
      const info = lib.get(ex.exerciseId);
      return {
        exerciseId: ex.exerciseId,
        name: info?.name ?? "Ejercicio",
        muscleGroup: info?.muscleGroup ?? "",
        completed: !!a.exerciseDone[ex.id],
        sets: a.logs[ex.id] ?? [],
      };
    }),
    warmupCompleted: a.routine.warmup.filter((w) => a.warmupDone[w.id]).length,
    warmupTotal: a.routine.warmup.length,
    stretchCompleted: a.routine.stretches.filter((w) => a.stretchDone[w.id]).length,
    stretchTotal: a.routine.stretches.length,
  };
  update((st) => ({
    ...st,
    // Nunca duplicar: si la sesión ya existía en el historial, se reemplaza.
    history: [...st.history.filter((h) => h.id !== entry.id), entry],
    activeSession: null,
  }));
  return entry;
}

export function discardWorkout() {
  update((s) => ({ ...s, activeSession: null }));
}

export function deleteHistoryEntry(id: string) {
  update((s) => ({ ...s, history: s.history.filter((h) => h.id !== id) }));
}
