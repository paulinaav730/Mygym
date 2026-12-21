import { optionalDays, scheduledDays } from "./routines";
import type { AppState, HistoryEntry, Weekday } from "./types";
import { addDays, dateKey, parseDateKey, startOfDay, startOfWeek } from "./utils";

/** Una sesión cuenta para la constancia si registró al menos una serie o actividad. */
export function countsForConsistency(h: HistoryEntry): boolean {
  return (
    h.status === "completada" ||
    h.exercises.some((e) => e.sets.some((s) => s.done)) ||
    h.warmupCompleted > 0 ||
    h.stretchCompleted > 0
  );
}

export function trainedDates(s: AppState): Set<string> {
  return new Set(s.history.filter(countsForConsistency).map((h) => h.date));
}

export interface Streaks {
  current: number;
  best: number;
}

/**
 * Racha basada en días programados: cada día programado cumplido suma 1,
 * un día programado pasado sin entrenar la rompe, los días de descanso no cuentan.
 * Hoy, si aún no se entrenó, no rompe la racha.
 * Días opcionales: si se entrena suman 1; si no, no la rompen.
 */
export function computeStreaks(s: AppState, today: Date = new Date()): Streaks {
  const days = scheduledDays(s);
  const optional = optionalDays(s);
  const trained = trainedDates(s);
  if (days.size === 0 && optional.size === 0) return { current: 0, best: 0 };

  let startTs = s.settings.createdAt;
  for (const h of s.history) startTs = Math.min(startTs, h.startedAt);
  let d = startOfDay(new Date(startTs));
  const end = startOfDay(today);
  const todayKey = dateKey(end);

  let current = 0;
  let best = 0;
  while (d <= end) {
    const key = dateKey(d);
    if (days.has(d.getDay() as Weekday)) {
      if (trained.has(key)) {
        current++;
        best = Math.max(best, current);
      } else if (key !== todayKey) {
        current = 0;
      }
    } else if (optional.has(d.getDay() as Weekday) && trained.has(key)) {
      current++;
      best = Math.max(best, current);
    }
    d = addDays(d, 1);
  }
  return { current, best };
}

export interface WeekSummary {
  scheduled: number; // días programados en la semana
  scheduledDone: number; // días programados cumplidos
  trainedDays: number; // días con entrenamiento (cualquiera)
  percent: number;
}

export function weekSummary(s: AppState, ref: Date = new Date()): WeekSummary {
  const days = scheduledDays(s);
  const trained = trainedDates(s);
  const start = startOfWeek(ref);
  let scheduled = 0;
  let scheduledDone = 0;
  let trainedDays = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    const key = dateKey(d);
    if (trained.has(key)) trainedDays++;
    if (days.has(d.getDay() as Weekday)) {
      scheduled++;
      if (trained.has(key)) scheduledDone++;
    }
  }
  return {
    scheduled,
    scheduledDone,
    trainedDays,
    percent: scheduled ? Math.round((scheduledDone / scheduled) * 100) : 0,
  };
}

export function monthSessions(s: AppState, ref: Date = new Date()): number {
  const prefix = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;
  return s.history.filter((h) => countsForConsistency(h) && h.date.startsWith(prefix)).length;
}

export function totalCompleted(s: AppState): number {
  return s.history.filter((h) => h.status === "completada").length;
}

export type DayStatus = "trained" | "missed" | "scheduled" | "rest" | "future-rest";

export function dayStatus(s: AppState, d: Date, today: Date = new Date()): DayStatus {
  const key = dateKey(d);
  const trained = trainedDates(s);
  if (trained.has(key)) return "trained";
  const isScheduled = scheduledDays(s).has(d.getDay() as Weekday);
  const t = startOfDay(today);
  const created = startOfDay(new Date(s.settings.createdAt));
  if (isScheduled) {
    if (d < t && d >= created) return "missed";
    if (d >= t) return "scheduled";
  }
  return d > t ? "future-rest" : "rest";
}

/** Próximo día programado a partir de mañana. */
export function nextScheduled(s: AppState, from: Date = new Date()) {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(startOfDay(from), i);
    const routine = s.routines.find((r) => !r.optional && r.days.includes(d.getDay() as Weekday));
    if (routine) return { date: d, routine };
  }
  return null;
}

/* ----------------------------- Progreso ----------------------------- */

export interface ExercisePoint {
  date: string;
  maxWeight: number | null;
  bestReps: number;
  volume: number;
}

export function exerciseProgress(s: AppState, exerciseId: string): ExercisePoint[] {
  return [...s.history]
    .sort((a, b) => a.startedAt - b.startedAt)
    .flatMap((h) => {
      const ex = h.exercises.find((e) => e.exerciseId === exerciseId);
      if (!ex) return [];
      const done = ex.sets.filter((x) => x.done);
      if (!done.length) return [];
      const weights = done.filter((x) => x.weight !== null).map((x) => x.weight as number);
      return [
        {
          date: h.date,
          maxWeight: weights.length ? Math.max(...weights) : null,
          bestReps: Math.max(...done.map((x) => x.reps ?? 0)),
          volume: done.reduce((acc, x) => acc + (x.weight ?? 0) * (x.reps ?? 0), 0),
        },
      ];
    });
}

export function sessionsPerWeek(s: AppState, weeks: number, ref: Date = new Date()) {
  const start = startOfWeek(ref);
  const out: { label: string; value: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const ws = addDays(start, -7 * w);
    const we = addDays(ws, 7);
    const value = s.history.filter((h) => {
      const d = parseDateKey(h.date);
      return countsForConsistency(h) && d >= ws && d < we;
    }).length;
    out.push({ label: `${ws.getDate()}/${ws.getMonth() + 1}`, value });
  }
  return out;
}

export function sessionsPerMonth(s: AppState, months: number, ref: Date = new Date()) {
  const names = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const out: { label: string; value: number }[] = [];
  for (let m = months - 1; m >= 0; m--) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - m, 1);
    out.push({ label: names[d.getMonth()], value: monthSessions(s, d) });
  }
  return out;
}
