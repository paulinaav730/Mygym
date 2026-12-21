"use client";

import { useState } from "react";
import { BarChart, LineChart } from "@/components/Charts";
import { Card, Empty, inputCls, Loading, PageHeader, ProgressBar } from "@/components/ui";
import { useAppState } from "@/lib/store";
import {
  computeStreaks,
  exerciseProgress,
  monthSessions,
  sessionsPerMonth,
  sessionsPerWeek,
  weekSummary,
} from "@/lib/stats";
import { parseDateKey } from "@/lib/utils";

function Box({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-zinc-950 p-3">
      <div className="text-xs text-zinc-400">{label}</div>
      <div className="text-2xl font-black">{value}</div>
    </div>
  );
}

export default function ProgressPage() {
  const s = useAppState();
  const [exId, setExId] = useState("");
  if (!s) return <Loading />;

  const week = weekSummary(s);
  const streaks = computeStreaks(s);
  // Ejercicios con registros en el historial (aunque ya no estén en la biblioteca).
  const exMap = new Map<string, string>();
  s.history.forEach((h) => h.exercises.forEach((e) => e.sets.some((x) => x.done) && exMap.set(e.exerciseId, e.name)));
  s.library.forEach((l) => exMap.has(l.id) && exMap.set(l.id, l.name));
  const options = [...exMap.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const selected = exId || options[0]?.[0] || "";
  const points = selected ? exerciseProgress(s, selected) : [];
  const weighted = points.filter((p) => p.maxWeight !== null) as (typeof points[number] & { maxWeight: number })[];
  const pr = weighted.length ? Math.max(...weighted.map((p) => p.maxWeight)) : null;
  const prPoint = pr === null ? undefined : weighted.find((p) => p.maxWeight === pr);
  const fmt = (d: string) => {
    const x = parseDateKey(d);
    return `${x.getDate()}/${x.getMonth() + 1}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Progreso" />

      <div className="grid grid-cols-2 gap-2">
        <Box label="Sesiones totales" value={s.history.length} />
        <Box label="Este mes" value={monthSessions(s)} />
        <Box label="Racha actual" value={streaks.current} />
        <Box label="Récord de racha" value={streaks.best} />
      </div>

      <Card>
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-bold">Cumplimiento semanal</span>
          <span className="text-zinc-400">
            {week.scheduledDone}/{week.scheduled} · {week.percent}%
          </span>
        </div>
        <ProgressBar value={week.percent} />
      </Card>

      <Card>
        <p className="mb-2 font-bold">Sesiones por semana (últimas 8)</p>
        <BarChart data={sessionsPerWeek(s, 8)} />
      </Card>

      <Card>
        <p className="mb-2 font-bold">Sesiones por mes (últimos 6)</p>
        <BarChart data={sessionsPerMonth(s, 6)} />
      </Card>

      <Card>
        <p className="mb-2 font-bold">Evolución por ejercicio</p>
        {options.length === 0 ? (
          <Empty>Registra series con peso para ver tu evolución.</Empty>
        ) : (
          <>
            <select className={inputCls} value={selected} onChange={(e) => setExId(e.target.value)}>
              {options.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Box label="Récord (kg)" value={pr ?? "—"} />
              <Box label="Sesiones" value={points.length} />
              <Box label="Mejores reps" value={points.length ? Math.max(...points.map((p) => p.bestReps)) : "—"} />
            </div>
            {prPoint && <p className="mt-2 text-xs text-zinc-400">Récord personal logrado el {fmt(prPoint.date)}.</p>}
            <p className="mb-1 mt-4 text-sm font-semibold text-zinc-300">Peso máximo por sesión</p>
            {weighted.length ? (
              <LineChart data={weighted.map((p) => ({ label: fmt(p.date), value: p.maxWeight }))} />
            ) : (
              <p className="text-sm text-zinc-500">Sin pesos registrados para este ejercicio.</p>
            )}
            <p className="mb-1 mt-4 text-sm font-semibold text-zinc-300">Volumen por sesión (kg × reps)</p>
            {points.some((p) => p.volume > 0) ? (
              <LineChart data={points.map((p) => ({ label: fmt(p.date), value: Math.round(p.volume) }))} />
            ) : (
              <p className="text-sm text-zinc-500">Sin volumen registrado (se calcula con peso × repeticiones).</p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
