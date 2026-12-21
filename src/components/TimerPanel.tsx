"use client";

import { Minus, Pause, Play, Plus, SkipForward } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { Timer } from "@/lib/types";
import { cx, formatTimer } from "@/lib/utils";
import {
  adjustTimer,
  finishTimerNow,
  pauseTimer,
  resumeTimer,
  timerRemaining,
} from "@/lib/workout";
import { Button, useNow } from "./ui";

/** Temporizador grande con controles. El tiempo se calcula desde marcas temporales. */
export function TimerPanel({
  timer,
  finishedContent,
  finishLabel = "FINALIZAR DESCANSO",
  title,
}: {
  timer: Timer;
  finishedContent?: ReactNode;
  finishLabel?: string;
  title?: ReactNode;
}) {
  const now = useNow(200);
  const ref = useRef<HTMLDivElement>(null);
  const finished = timerRemaining(timer, now) <= 0;
  // Asegura que el temporizador quede a la vista al aparecer y al terminar.
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [timer.kind, timer.itemId, finished]);
  const remaining = timerRemaining(timer, now);
  const done = remaining <= 0;
  const paused = timer.pausedRemainingMs !== null && !done;
  const pct = timer.durationMs > 0 ? (1 - remaining / timer.durationMs) * 100 : 100;

  return (
    <div
      ref={ref}
      className={cx(
        "scroll-mt-4 rounded-2xl border-2 p-4 text-center",
        done ? "animate-pulse border-lime-400 bg-lime-400/15" : "border-sky-500 bg-sky-500/10",
      )}
      role="timer"
      aria-live="polite"
    >
      <div className="text-sm font-bold uppercase tracking-widest text-zinc-300">{title ?? timer.label}</div>
      <div className={cx("my-2 font-mono text-7xl font-black tabular-nums", done ? "text-lime-400" : "text-white")}>
        {formatTimer(remaining)}
      </div>
      {done ? (
        <div className="mb-2 text-lg font-extrabold text-lime-400">¡TIEMPO CUMPLIDO!</div>
      ) : (
        <div className="mx-auto mb-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full bg-sky-400" style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
      )}
      {paused && <div className="mb-2 text-sm font-bold text-amber-400">EN PAUSA</div>}

      {!done && (
        <div className="grid grid-cols-3 gap-2">
          <Button onClick={() => adjustTimer(-15)} aria-label="Quitar 15 segundos">
            <Minus size={18} />15s
          </Button>
          {paused ? (
            <Button variant="primary" onClick={resumeTimer}>
              <Play size={18} /> Reanudar
            </Button>
          ) : (
            <Button onClick={pauseTimer}>
              <Pause size={18} /> Pausar
            </Button>
          )}
          <Button onClick={() => adjustTimer(15)} aria-label="Agregar 15 segundos">
            <Plus size={18} />15s
          </Button>
          <Button className="col-span-3" variant="ghost" onClick={finishTimerNow}>
            <SkipForward size={18} /> {finishLabel}
          </Button>
        </div>
      )}
      {done && (
        <div className="flex flex-col gap-2">
          {finishedContent}
          <Button variant="ghost" size="sm" onClick={() => adjustTimer(15)}>
            <Plus size={16} /> 15 s más
          </Button>
        </div>
      )}
    </div>
  );
}
