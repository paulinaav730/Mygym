"use client";

import { MY_EXERCISES } from "@/data/myExercises";
import { MY_ROUTINES, MY_RULES, SEED_VERSION } from "@/data/myRoutines";
import { getState, update } from "./store";
import type { AppState, ExerciseInfo, Routine, Weekday } from "./types";
import { deepClone, uid } from "./utils";

export function newRoutine(): Routine {
  return {
    id: uid(),
    name: "",
    days: [],
    muscleGroup: "",
    estimatedMin: 60,
    warmup: [],
    exercises: [],
    stretches: [],
    createdAt: Date.now(),
  };
}

export function newExerciseInfo(partial: Partial<ExerciseInfo> = {}): ExerciseInfo {
  return {
    id: uid(),
    name: "",
    muscleGroup: "",
    equipment: "",
    primaryMuscles: [],
    secondaryMuscles: [],
    startPosition: "",
    steps: [],
    technique: "",
    breathing: "",
    commonMistakes: [],
    safetyTips: [],
    demoUrl: "",
    ...partial,
  };
}

export function saveRoutine(r: Routine) {
  update((s) => {
    const exists = s.routines.some((x) => x.id === r.id);
    return {
      ...s,
      routines: exists
        ? s.routines.map((x) => (x.id === r.id ? r : x))
        : [...s.routines, r],
    };
  });
}

export function deleteRoutine(id: string) {
  update((s) => ({ ...s, routines: s.routines.filter((r) => r.id !== id) }));
}

export function duplicateRoutine(id: string): string | null {
  const src = getState().routines.find((r) => r.id === id);
  if (!src) return null;
  const copy = deepClone(src);
  copy.id = uid();
  copy.name = `${src.name} (copia)`;
  copy.days = [];
  copy.createdAt = Date.now();
  copy.warmup.forEach((w) => (w.id = uid()));
  copy.stretches.forEach((w) => (w.id = uid()));
  const idMap = new Map<string, string>();
  copy.exercises.forEach((e) => {
    const nid = uid();
    idMap.set(e.id, nid);
    e.id = nid;
  });
  if (copy.circuit) copy.circuit.exerciseIds = copy.circuit.exerciseIds.map((id) => idMap.get(id) ?? id);
  update((s) => ({ ...s, routines: [...s.routines, copy] }));
  return copy.id;
}

/** Asigna una rutina (o ninguna) a un día de la semana. */
export function assignDay(day: Weekday, routineId: string | null) {
  update((s) => ({
    ...s,
    routines: s.routines.map((r) => {
      const has = r.days.includes(day);
      if (r.id === routineId && !has) {
        return { ...r, days: [...r.days, day].sort() as Weekday[] };
      }
      if (r.id !== routineId && has) {
        return { ...r, days: r.days.filter((d) => d !== day) };
      }
      return r;
    }),
  }));
}

export function saveExerciseInfo(info: ExerciseInfo) {
  update((s) => {
    const exists = s.library.some((x) => x.id === info.id);
    return {
      ...s,
      library: exists
        ? s.library.map((x) => (x.id === info.id ? info : x))
        : [...s.library, info],
    };
  });
}

export function exerciseInUse(s: AppState, id: string): boolean {
  return s.routines.some((r) => r.exercises.some((e) => e.exerciseId === id));
}

export function deleteExerciseInfo(id: string) {
  update((s) => ({ ...s, library: s.library.filter((x) => x.id !== id) }));
}

export function routinesForDay(s: AppState, day: Weekday): Routine[] {
  return s.routines.filter((r) => r.days.includes(day));
}

/** Días obligatorios (rutinas no opcionales): cuentan para la racha y el cumplimiento. */
export function scheduledDays(s: AppState): Set<Weekday> {
  const set = new Set<Weekday>();
  s.routines.filter((r) => !r.optional).forEach((r) => r.days.forEach((d) => set.add(d)));
  return set;
}

/** Días con solo rutinas opcionales: suman a la racha si se entrena, no la rompen. */
export function optionalDays(s: AppState): Set<Weekday> {
  const required = scheduledDays(s);
  const set = new Set<Weekday>();
  s.routines.filter((r) => r.optional).forEach((r) => r.days.forEach((d) => !required.has(d) && set.add(d)));
  return set;
}

/**
 * Restaura las rutinas originales del usuario y sus fichas.
 * Reemplaza solo las rutinas/fichas con esos ids; conserva el resto, el historial
 * y las URLs de demostración ya guardadas.
 */
export function restoreMyRoutines() {
  update((s) => {
    const routineIds = new Set(MY_ROUTINES.map((r) => r.id));
    const lib = new Map(s.library.map((l) => [l.id, l]));
    const sheets = MY_EXERCISES.map((e) => ({ ...e, demoUrl: lib.get(e.id)?.demoUrl || e.demoUrl }));
    const sheetIds = new Set(sheets.map((e) => e.id));
    return {
      ...s,
      routines: [
        ...deepClone(MY_ROUTINES).map((r) => ({ ...r, createdAt: Date.now() })),
        ...s.routines.filter((r) => !routineIds.has(r.id)),
      ],
      library: [...sheets, ...s.library.filter((l) => !sheetIds.has(l.id))],
      settings: {
        ...s.settings,
        rules: s.settings.rules?.length ? s.settings.rules : [...MY_RULES],
        seedVersion: SEED_VERSION,
      },
    };
  });
}
