"use client";

import { assignDay } from "@/lib/routines";
import type { AppState, Weekday } from "@/lib/types";
import { WEEK_ORDER, WEEKDAYS_LONG } from "@/lib/utils";
import { inputCls } from "./ui";

/** Asignación de una rutina (o descanso) a cada día de la semana. */
export function DaySchedule({ s }: { s: AppState }) {
  return (
    <div>
      <p className="mb-3 text-sm text-zinc-400">Los días sin rutina son días de descanso y no rompen la racha. Las rutinas opcionales suman a la racha si las haces y no la rompen si no.</p>
      <div className="flex flex-col gap-2">
        {WEEK_ORDER.map((d: Weekday) => {
          const current = s.routines.find((r) => r.days.includes(d));
          return (
            <label key={d} className="grid grid-cols-[6.5rem_1fr] items-center gap-2">
              <span className="font-semibold">{WEEKDAYS_LONG[d]}</span>
              <select className={inputCls} value={current?.id ?? ""} onChange={(e) => assignDay(d, e.target.value || null)}>
                <option value="">Descanso</option>
                {s.routines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name || "Sin nombre"}
                    {r.optional ? " (opcional)" : ""}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    </div>
  );
}
