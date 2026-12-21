"use client";

import { CheckCircle2, ChevronDown, ChevronUp, Circle, Trash2 } from "lucide-react";
import { useState } from "react";
import { Card, Empty, Loading, PageHeader } from "@/components/ui";
import { useAppState } from "@/lib/store";
import type { HistoryEntry } from "@/lib/types";
import { cx, formatClock, formatDuration, formatShortDate } from "@/lib/utils";
import { deleteHistoryEntry } from "@/lib/workout";

function Entry({ h }: { h: HistoryEntry }) {
  const [open, setOpen] = useState(false);
  const sets = h.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
  const totalSets = h.exercises.reduce((n, e) => n + e.sets.length, 0);
  return (
    <Card>
      <button type="button" className="flex w-full items-start justify-between gap-2 text-left" onClick={() => setOpen(!open)}>
        <div>
          <p className="text-sm text-zinc-400">{formatShortDate(h.date)}</p>
          <p className="text-lg font-bold">{h.routineName}</p>
          <p className="text-sm text-zinc-400">
            {formatClock(h.startedAt)}–{formatClock(h.endedAt)} · {formatDuration(h.durationSec)}
          </p>
          <p className="text-sm text-zinc-400">
            {h.exercises.filter((e) => e.completed).length}/{h.exercises.length} ejercicios · {sets}/{totalSets} series
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span
            className={cx(
              "rounded-full px-2 py-0.5 text-xs font-bold uppercase",
              h.status === "completada" ? "bg-calm-400/20 text-calm-400" : "bg-amber-400/20 text-amber-300",
            )}
          >
            {h.status}
          </span>
          {open ? <ChevronUp /> : <ChevronDown />}
        </div>
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-3 border-t border-zinc-800 pt-3">
          <p className="text-sm text-zinc-400">
            Calentamiento {h.warmupCompleted}/{h.warmupTotal} · Estiramiento {h.stretchCompleted}/{h.stretchTotal}
          </p>
          {h.exercises.map((e, i) => (
            <div key={i}>
              <p className="flex items-center gap-2 font-bold">
                {e.completed ? <CheckCircle2 size={18} className="shrink-0 text-calm-400" aria-label="Completado" /> : <Circle size={18} className="shrink-0 text-zinc-500" aria-label="Pendiente" />}
                {e.name}
              </p>
              <table className="mt-1 w-full text-sm">
                <thead className="text-xs text-zinc-500">
                  <tr>
                    <th className="text-left">Serie</th>
                    <th className="text-left">Objetivo</th>
                    <th className="text-right">Peso</th>
                    <th className="text-right">Reps</th>
                  </tr>
                </thead>
                <tbody>
                  {e.sets.map((st, k) => (
                    <tr key={k} className={st.done ? "" : "text-zinc-600"}>
                      <td>{k + 1}</td>
                      <td>
                        {st.targetReps || "—"}
                        {st.targetWeight !== null ? ` × ${st.targetWeight} kg` : ""}
                      </td>
                      <td className="text-right">{st.done ? `${st.weight ?? "—"} kg` : "—"}</td>
                      <td className="text-right">{st.done ? (st.reps ?? "—") : "no hecha"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <button
            type="button"
            className="flex items-center gap-1 self-end text-sm text-red-400"
            onClick={() => confirm("¿Eliminar este entrenamiento del historial?") && deleteHistoryEntry(h.id)}
          >
            <Trash2 size={16} /> Eliminar registro
          </button>
        </div>
      )}
    </Card>
  );
}

export default function HistoryPage() {
  const s = useAppState();
  if (!s) return <Loading />;
  const list = [...s.history].sort((a, b) => b.startedAt - a.startedAt);
  return (
    <div className="flex flex-col gap-3">
      <PageHeader title="Historial" subtitle={`${list.length} entrenamientos registrados`} />
      {list.length === 0 && <Empty>Aún no hay entrenamientos registrados.</Empty>}
      {list.map((h) => (
        <Entry key={h.id} h={h} />
      ))}
    </div>
  );
}
