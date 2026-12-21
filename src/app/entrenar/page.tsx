"use client";

import {
  CheckCircle2,
  ChevronRight,
  Circle,
  Flag,
  MoreVertical,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Timer as TimerIcon,
  Trash2,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Demo } from "@/components/Demo";
import { stretchAnimationFor, warmupAnimationFor } from "@/data/animations";
import type { Anim } from "@/lib/figure";
import { HowToButton } from "@/components/ExerciseDetail";
import { TimerPanel } from "@/components/TimerPanel";
import { Button, Card, Empty, Loading, Modal, NumberStepper, ProgressBar, useNow } from "@/components/ui";
import { routinesForDay } from "@/lib/routines";
import { useAppState } from "@/lib/store";
import type { ActiveSession, AppState, ExerciseInfo, HistoryEntry, SetLog, Stage, Timer, Weekday } from "@/lib/types";
import { cx, formatDuration, formatRepsTarget, formatSeconds, formatTimer } from "@/lib/utils";
import {
  addExtraSet,
  circuitNextIndex,
  circuitRound,
  clearTimer,
  completeSet,
  discardWorkout,
  finishWorkout,
  goToNextExercise,
  inCircuit,
  lastSetsFor,
  mainStageComplete,
  markExerciseDone,
  pauseWorkout,
  reopenExercise,
  resumeWorkout,
  selectExercise,
  sessionElapsedMs,
  setStage,
  startActivityTimer,
  startWorkout,
  toggleStretch,
  toggleWarmup,
  undoSet,
  updateSetLog,
} from "@/lib/workout";

/* ------------------------------ Selección ------------------------------ */

function StartView({ s, summary }: { s: AppState; summary: HistoryEntry | null }) {
  const today = routinesForDay(s, new Date().getDay() as Weekday);
  const others = s.routines.filter((r) => !today.includes(r));
  return (
    <div className="flex flex-col gap-4">
      {summary && <Summary entry={summary} />}
      <h1 className="text-2xl font-extrabold">Entrenamiento</h1>
      {s.routines.length === 0 && (
        <Empty>
          No hay rutinas. <Link href="/rutinas" className="font-bold text-calm-400 underline">Crear rutina</Link>
        </Empty>
      )}
      {today.length > 0 && <p className="text-sm font-bold uppercase text-calm-400">Programada para hoy</p>}
      {[...today, ...others].map((r, i) => (
        <Card key={r.id} className={i < today.length ? "border-calm-400/60" : undefined}>
          <p className="text-lg font-bold">{r.name}</p>
          <p className="mb-3 text-sm text-zinc-400">
            {r.muscleGroup || "—"} · {r.exercises.length} ejercicios · ~{r.estimatedMin} min
          </p>
          <Button variant={i < today.length ? "primary" : "secondary"} size="lg" className="w-full" onClick={() => startWorkout(r.id)}>
            <Play /> INICIAR ENTRENAMIENTO
          </Button>
        </Card>
      ))}
    </div>
  );
}

function Summary({ entry }: { entry: HistoryEntry }) {
  const sets = entry.exercises.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0);
  return (
    <Card className="border-calm-400 bg-calm-400/10">
      <div className="flex items-center gap-2 text-calm-400">
        <Trophy /> <span className="text-lg font-extrabold">¡Entrenamiento guardado!</span>
      </div>
      <p className="mt-1 font-bold">{entry.routineName}</p>
      <p className="text-sm text-zinc-300">
        {formatDuration(entry.durationSec)} · {entry.exercises.filter((e) => e.completed).length}/{entry.exercises.length} ejercicios · {sets} series ·{" "}
        {entry.status}
      </p>
      <Link href="/historial" className="mt-2 inline-block text-sm font-bold text-calm-400 underline">
        Ver en historial
      </Link>
    </Card>
  );
}

/* ------------------------------ Etapa 1 y 3 ------------------------------ */

function ActivityCard({
  a,
  id,
  name,
  subtitle,
  instructions,
  durationSec,
  done,
  onToggle,
  demoUrl,
  anim,
}: {
  a: ActiveSession;
  id: string;
  name: string;
  subtitle?: string;
  instructions: string;
  durationSec: number;
  done: boolean;
  onToggle: () => void;
  demoUrl?: string;
  anim?: Anim;
}) {
  const timerHere = a.timer?.kind === "activity" && a.timer.itemId === id ? a.timer : null;
  return (
    <Card className={cx(done && "border-calm-400/50 opacity-80")}>
      <div className="flex items-start gap-3">
        <button type="button" aria-label={done ? "Marcar como pendiente" : "Marcar como completada"} onClick={onToggle} className="mt-0.5 shrink-0">
          {done ? <CheckCircle2 size={34} className="text-calm-400" /> : <Circle size={34} className="text-zinc-500" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={cx("text-lg font-bold", done && "line-through")}>{name || "Sin nombre"}</p>
          {subtitle && <p className="text-sm text-calm-400">{subtitle}</p>}
          {durationSec > 0 && <p className="text-sm text-zinc-400">Duración: {formatSeconds(durationSec)}</p>}
        </div>
      </div>
      {(demoUrl !== undefined || anim) && (
        <div className="mt-3">
          <Demo url={demoUrl ?? ""} compact searchQuery={name} anim={anim} />
        </div>
      )}
      {instructions && <p className="mt-3 whitespace-pre-line text-base font-semibold text-zinc-100">{instructions}</p>}
      <div className={cx("mt-3", durationSec <= 0 && !timerHere && "hidden")}>
        {timerHere ? (
          <TimerPanel
            timer={timerHere}
            title={name}
            finishLabel="DETENER CRONÓMETRO"
            finishedContent={
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  if (!done) onToggle();
                  clearTimer();
                }}
              >
                <CheckCircle2 /> MARCAR COMPLETADA
              </Button>
            }
          />
        ) : (
          <Button className="w-full" onClick={() => startActivityTimer(name, durationSec, id)} disabled={durationSec <= 0}>
            <TimerIcon size={18} /> Iniciar cronómetro ({formatTimer(durationSec * 1000)})
          </Button>
        )}
      </div>
    </Card>
  );
}

function WarmupStage({ a }: { a: ActiveSession }) {
  const items = a.routine.warmup;
  const done = items.filter((w) => a.warmupDone[w.id]).length;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-400">
        {done}/{items.length} actividades completadas
      </p>
      {items.length === 0 && <Empty>Esta rutina no tiene actividades de calentamiento.</Empty>}
      {items.map((w) => (
        <ActivityCard
          key={w.id}
          a={a}
          id={w.id}
          name={w.name}
          instructions={w.instructions}
          durationSec={w.durationSec}
          done={!!a.warmupDone[w.id]}
          onToggle={() => toggleWarmup(w.id)}
          anim={warmupAnimationFor(w.name, a.routine.exercises[0]?.exerciseId)}
        />
      ))}
      <Button variant="primary" size="xl" onClick={() => setStage("main")}>
        AVANZAR AL ENTRENAMIENTO PRINCIPAL <ChevronRight />
      </Button>
    </div>
  );
}

function StretchStage({ a, onFinish }: { a: ActiveSession; onFinish: () => void }) {
  const items = a.routine.stretches;
  const done = items.filter((w) => a.stretchDone[w.id]).length;
  const all = done === items.length;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-400">
        {done}/{items.length} estiramientos completados
      </p>
      {items.length === 0 && <Empty>Esta rutina no tiene estiramientos.</Empty>}
      {items.map((w) => (
        <ActivityCard
          key={w.id}
          a={a}
          id={w.id}
          name={w.name}
          subtitle={w.muscle ? `Músculo: ${w.muscle}` : undefined}
          instructions={w.instructions}
          durationSec={w.durationSec}
          done={!!a.stretchDone[w.id]}
          onToggle={() => toggleStretch(w.id)}
          demoUrl={w.demoUrl}
          anim={stretchAnimationFor(w.name)}
        />
      ))}
      {all ? (
        <Button variant="primary" size="xl" onClick={onFinish}>
          <Flag /> FINALIZAR ENTRENAMIENTO
        </Button>
      ) : (
        <p className="text-center text-sm text-zinc-500">Completa todos los estiramientos para finalizar.</p>
      )}
    </div>
  );
}

/* ------------------------------ Etapa 2 ------------------------------ */

function SetRow({
  exId,
  idx,
  log,
  current,
  restTimer,
  last,
}: {
  exId: string;
  idx: number;
  log: SetLog;
  current: boolean;
  restTimer: Timer | null;
  last: SetLog | null;
}) {
  const [editing, setEditing] = useState(false);
  const target = `${formatRepsTarget(log.targetReps)}${log.targetWeight !== null ? ` × ${log.targetWeight} kg` : ""}`;

  if (log.done && !editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex w-full items-center justify-between rounded-xl bg-calm-400/10 px-3 py-3 text-left"
      >
        <span className="flex items-center gap-2 font-bold">
          <CheckCircle2 size={20} className="text-calm-400" /> Serie {idx + 1}
        </span>
        <span className="font-mono font-bold">
          {log.weight ?? "—"} kg × {log.reps ?? "—"}
        </span>
      </button>
    );
  }

  if (!current && !editing) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-zinc-800/50 px-3 py-3 text-zinc-400">
        <span className="font-semibold">Serie {idx + 1}</span>
        <span className="text-sm">Objetivo: {target}</span>
      </div>
    );
  }

  return (
    <div className={cx("rounded-xl border-2 p-3", editing ? "border-zinc-600" : "border-calm-400")}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-lg font-extrabold">
          {editing ? `Editar serie ${idx + 1}` : `SERIE ${idx + 1}`}
        </span>
        <span className="text-sm text-zinc-400">Objetivo: {target}</span>
      </div>
      {last && !editing && (
        <p className="mb-2 text-xs text-sky-300">
          Último entrenamiento: {last.weight ?? "—"} kg × {last.reps ?? "—"} (sugerido)
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <NumberStepper label="Peso usado" unit="kg" step={2.5} value={log.weight} onChange={(v) => updateSetLog(exId, idx, { weight: v })} />
        <NumberStepper label="Reps hechas" value={log.reps} onChange={(v) => updateSetLog(exId, idx, { reps: v })} />
      </div>
      {editing ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            variant="danger"
            onClick={() => {
              undoSet(exId, idx);
              setEditing(false);
            }}
          >
            <RotateCcw size={16} /> Deshacer serie
          </Button>
          <Button variant="primary" onClick={() => setEditing(false)}>
            Listo
          </Button>
        </div>
      ) : restTimer ? (
        <div className="mt-3">
          <TimerPanel
            timer={restTimer}
            title={`${restTimer.label} · próxima: serie ${idx + 1}`}
            finishedContent={
              <Button variant="primary" size="xl" onClick={clearTimer}>
                <Play /> COMENZAR SIGUIENTE SERIE
              </Button>
            }
          />
        </div>
      ) : (
        <Button variant="primary" size="xl" className="mt-3 w-full" onClick={() => completeSet(exId, idx)}>
          <CheckCircle2 /> SERIE {idx + 1} COMPLETADA
        </Button>
      )}
    </div>
  );
}

function ExerciseHeader({
  info,
  ex,
  index,
  total,
  circuit,
}: {
  info?: ExerciseInfo;
  ex: ActiveSession["routine"]["exercises"][number];
  index: number;
  total: number;
  circuit: { round: number; total: number; betweenSec: number; afterRoundSec: number } | null;
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase text-calm-400">
        Ejercicio {index + 1} de {total}
      </p>
      {circuit && (
        <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1 text-sm font-extrabold text-sky-300">
          <Repeat size={14} /> CIRCUITO · Ronda {circuit.round} de {circuit.total}
        </p>
      )}
      <h2 className="text-2xl font-black">{info?.name ?? "Ejercicio"}</h2>
      <div className="mt-1 flex flex-wrap gap-2 text-xs">
        {info?.muscleGroup && <span className="rounded-full bg-zinc-800 px-2 py-1">{info.muscleGroup}</span>}
        {info?.equipment && <span className="rounded-full bg-zinc-800 px-2 py-1">{info.equipment}</span>}
        <span className="rounded-full bg-zinc-800 px-2 py-1">{ex.sets.length} series</span>
      </div>
      {circuit ? (
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-zinc-300">
          <div className="rounded-lg bg-zinc-950 p-2">
            Entre ejercicios del circuito<br />
            <b className="text-base">{formatSeconds(circuit.betweenSec)}</b>
          </div>
          <div className="rounded-lg bg-zinc-950 p-2">
            Al terminar cada ronda<br />
            <b className="text-base">{formatSeconds(circuit.afterRoundSec)}</b>
          </div>
        </div>
      ) : (
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-zinc-300">
        <div className="rounded-lg bg-zinc-950 p-2">
          Descanso entre series<br />
          <b className="text-base">{formatSeconds(ex.restBetweenSetsSec)}</b>
        </div>
        <div className="rounded-lg bg-zinc-950 p-2">
          Descanso entre ejercicios<br />
          <b className="text-base">{formatSeconds(ex.restAfterExerciseSec)}</b>
        </div>
      </div>
      )}
    </div>
  );
}

function MainStage({ a, s }: { a: ActiveSession; s: AppState }) {
  const exercises = a.routine.exercises;
  const lib = new Map(s.library.map((l) => [l.id, l]));
  if (exercises.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <Empty>Esta rutina no tiene ejercicios principales.</Empty>
        <Button variant="primary" size="xl" onClick={() => setStage("stretch")}>
          IR A ESTIRAMIENTO <ChevronRight />
        </Button>
      </div>
    );
  }

  const idx = Math.min(a.exerciseIndex, exercises.length - 1);
  const ex = exercises[idx];
  const info = lib.get(ex.exerciseId);
  const logs = a.logs[ex.id] ?? [];
  const doneCount = logs.filter((l) => l.done).length;
  const currentSet = logs.findIndex((l) => !l.done);
  const exDone = !!a.exerciseDone[ex.id];
  const last = lastSetsFor(s, ex.exerciseId);
  const lastWeight = last?.filter((x) => x.weight !== null).map((x) => x.weight).pop();

  const totalSets = exercises.reduce((n, e) => n + (a.logs[e.id]?.length ?? 0), 0);
  const totalDone = exercises.reduce((n, e) => n + (a.logs[e.id]?.filter((l) => l.done).length ?? 0), 0);
  const allDone = mainStageComplete(a);

  const circ = inCircuit(a, ex.id) && !exDone ? circuitRound(a) : null;
  const circuitInfo =
    circ && a.routine.circuit
      ? { ...circ, betweenSec: a.routine.circuit.restBetweenExercisesSec, afterRoundSec: a.routine.circuit.restAfterRoundSec }
      : null;

  // Próximo ejercicio pendiente (en circuito: el siguiente del circuito)
  const circNext = circ ? circuitNextIndex(a, ex.id) : null;
  let nextIdx: number | null = circNext !== null && circNext !== idx ? circNext : null;
  for (let k = 1; nextIdx === null && k <= exercises.length; k++) {
    const i = (idx + k) % exercises.length;
    if (i !== idx && !a.exerciseDone[exercises[i].id]) {
      nextIdx = i;
      break;
    }
  }
  const nextEx = nextIdx !== null ? exercises[nextIdx] : null;
  const nextInfo = nextEx ? lib.get(nextEx.exerciseId) : undefined;

  const setTimer = a.timer?.kind === "set" ? a.timer : null;
  const exTimer = a.timer?.kind === "exercise" ? a.timer : null;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="mb-1 flex justify-between text-xs text-zinc-400">
          <span>Progreso total</span>
          <span>
            {totalDone}/{totalSets} series
          </span>
        </div>
        <ProgressBar value={totalSets ? (totalDone / totalSets) * 100 : 0} />
      </div>

      {allDone && !exTimer && (
        <Card className="border-calm-400 text-center">
          <Trophy className="mx-auto text-calm-400" size={40} />
          <p className="mt-1 text-xl font-extrabold">¡Entrenamiento principal completado!</p>
          <Button variant="primary" size="xl" className="mt-3 w-full" onClick={() => setStage("stretch")}>
            IR A ESTIRAMIENTO <ChevronRight />
          </Button>
        </Card>
      )}

      {a.awaitingNextExercise && nextEx ? (
        <>
          <div className="rounded-2xl bg-calm-400 p-4 text-center text-black">
            <CheckCircle2 className="mx-auto" size={36} />
            <p className="text-2xl font-black">EJERCICIO COMPLETADO</p>
            <p className="font-semibold">{info?.name}</p>
          </div>
          {exTimer && (
            <TimerPanel
              timer={exTimer}
              title="Descanso entre ejercicios"
              finishedContent={
                <Button variant="primary" size="xl" onClick={goToNextExercise}>
                  SIGUIENTE: {nextInfo?.name ?? "Ejercicio"} <ChevronRight />
                </Button>
              }
            />
          )}
          <Card>
            <p className="text-xs font-bold uppercase text-zinc-400">Próximo ejercicio</p>
            <p className="text-xl font-bold">{nextInfo?.name ?? "Ejercicio"}</p>
            <p className="mb-3 text-sm text-zinc-400">
              {nextEx.sets.length} series · {nextEx.sets.map((x) => formatRepsTarget(x.reps)).join(" / ")}
            </p>
            <HowToButton info={nextInfo} className="w-full" />
            {!exTimer && (
              <Button variant="primary" size="xl" className="mt-2 w-full" onClick={goToNextExercise}>
                EMPEZAR {nextInfo?.name ?? "SIGUIENTE"} <ChevronRight />
              </Button>
            )}
          </Card>
        </>
      ) : (
        <>
          <Card>
            <ExerciseHeader info={info} ex={ex} index={idx} total={exercises.length} circuit={circuitInfo} />
            <div className="mt-3">
              <Demo url={info?.demoUrl ?? ""} compact searchQuery={info?.name} exerciseId={info?.id} />
            </div>
            <HowToButton info={info} className="mt-2 w-full" />
            {ex.notes && <p className="mt-2 rounded-lg bg-zinc-950 p-2 text-sm text-amber-200">{ex.notes}</p>}
            {lastWeight !== undefined && lastWeight !== null && (
              <p className="mt-2 text-sm text-sky-300">Último peso usado: {lastWeight} kg</p>
            )}

            <div className="my-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-xs text-zinc-400">Serie actual</div>
                <div className="text-xl font-black">{currentSet >= 0 ? `${currentSet + 1}/${logs.length}` : "—"}</div>
              </div>
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-xs text-zinc-400">Completadas</div>
                <div className="text-xl font-black text-calm-400">{doneCount}</div>
              </div>
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-xs text-zinc-400">Restantes</div>
                <div className="text-xl font-black">{logs.length - doneCount}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {logs.map((log, i) => (
                <SetRow
                  key={i}
                  exId={ex.id}
                  idx={i}
                  log={log}
                  current={i === currentSet && !exDone}
                  restTimer={setTimer}
                  last={last ? (last[i] ?? last[last.length - 1]) : null}
                />
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" onClick={() => addExtraSet(ex.id)}>
                <Plus size={16} /> Serie extra
              </Button>
              {exDone ? (
                <Button size="sm" onClick={() => reopenExercise(ex.id)}>
                  <RotateCcw size={16} /> Reabrir ejercicio
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    if (doneCount === logs.length || confirm("Quedan series sin completar. ¿Marcar el ejercicio como completado?")) {
                      markExerciseDone(ex.id);
                    }
                  }}
                >
                  <CheckCircle2 size={16} /> Marcar completado
                </Button>
              )}
            </div>
          </Card>

          {nextInfo && (
            <div className="flex items-center justify-between rounded-xl bg-zinc-900 px-4 py-3 text-sm">
              <span className="text-zinc-400">Próximo ejercicio</span>
              <span className="font-bold">{nextInfo.name}</span>
            </div>
          )}
        </>
      )}

      <Card>
        <p className="mb-2 text-sm font-bold">Todos los ejercicios</p>
        <ol className="flex flex-col gap-1">
          {exercises.map((e, i) => {
            const inf = lib.get(e.exerciseId);
            const l = a.logs[e.id] ?? [];
            const d = !!a.exerciseDone[e.id];
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => selectExercise(i)}
                  className={cx(
                    "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left",
                    i === idx && !a.awaitingNextExercise ? "bg-zinc-800" : "hover:bg-zinc-800/60",
                  )}
                >
                  <span className="flex items-center gap-2">
                    {d ? <CheckCircle2 size={18} className="text-calm-400" /> : <Circle size={18} className="text-zinc-600" />}
                    <span className={cx(d && "text-zinc-400")}>{inf?.name ?? "Ejercicio"}</span>
                    {inCircuit(a, e.id) && <Repeat size={14} className="text-sky-400" aria-label="En circuito" />}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {l.filter((x) => x.done).length}/{l.length}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}

/* ------------------------------ Sesión ------------------------------ */

const STAGES: { k: Stage; label: string }[] = [
  { k: "warmup", label: "1 · Calentamiento" },
  { k: "main", label: "2 · Principal" },
  { k: "stretch", label: "3 · Estiramiento" },
];

function SessionView({ a, s, onFinished }: { a: ActiveSession; s: AppState; onFinished: (h: HistoryEntry) => void }) {
  const now = useNow(1000);
  const [menu, setMenu] = useState(false);

  const finish = (status: "completada" | "parcial") => {
    const h = finishWorkout(status);
    if (h) onFinished(h);
  };

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold">{a.routine.name}</h1>
          <p className="flex items-center gap-1 font-mono text-sm text-zinc-400">
            <TimerIcon size={14} aria-hidden /> {formatTimer(sessionElapsedMs(a, now))}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={pauseWorkout} aria-label="Pausar entrenamiento">
            <Pause size={18} /> Pausa
          </Button>
          <Button onClick={() => setMenu(true)} aria-label="Más opciones">
            <MoreVertical size={18} />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-900 p-1">
        {STAGES.map((st) => (
          <button
            key={st.k}
            type="button"
            onClick={() => setStage(st.k)}
            className={cx("rounded-lg py-2 text-xs font-bold", a.stage === st.k ? "bg-calm-400 text-black" : "text-zinc-300")}
          >
            {st.label}
          </button>
        ))}
      </div>

      {a.stage === "warmup" && <WarmupStage a={a} />}
      {a.stage === "main" && <MainStage a={a} s={s} />}
      {a.stage === "stretch" && <StretchStage a={a} onFinish={() => finish(mainStageComplete(a) ? "completada" : "parcial")} />}

      {a.paused && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/90 p-6 text-center">
          <Pause size={56} className="text-amber-400" />
          <p className="text-3xl font-black">ENTRENAMIENTO EN PAUSA</p>
          <p className="text-zinc-400">Tu progreso está guardado. El cronómetro y el descanso están detenidos.</p>
          <Button variant="primary" size="xl" className="w-full max-w-sm" onClick={resumeWorkout}>
            <Play /> CONTINUAR
          </Button>
        </div>
      )}

      <Modal open={menu} onClose={() => setMenu(false)} title="Opciones del entrenamiento">
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            onClick={() => {
              if (confirm("¿Terminar ahora y guardar el entrenamiento como parcial?")) {
                setMenu(false);
                finish(mainStageComplete(a) ? "completada" : "parcial");
              }
            }}
          >
            <Flag size={18} /> Terminar y guardar ahora
          </Button>
          <Button
            size="lg"
            variant="danger"
            onClick={() => {
              if (confirm("¿Descartar este entrenamiento? No se guardará nada de esta sesión.")) {
                setMenu(false);
                discardWorkout();
              }
            }}
          >
            <Trash2 size={18} /> Descartar entrenamiento
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default function TrainPage() {
  const s = useAppState();
  const [summary, setSummary] = useState<HistoryEntry | null>(null);
  if (!s) return <Loading />;
  if (!s.activeSession) return <StartView s={s} summary={summary} />;
  return <SessionView a={s.activeSession} s={s} onFinished={setSummary} />;
}
