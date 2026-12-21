"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { dayStatus, type DayStatus } from "@/lib/stats";
import type { AppState } from "@/lib/types";
import { addDays, cx, MONTHS, startOfWeek } from "@/lib/utils";

const styles: Record<DayStatus, string> = {
  trained: "bg-lime-400 text-black font-bold",
  missed: "bg-red-600/30 text-red-300",
  scheduled: "border border-lime-400/60 text-zinc-100",
  rest: "text-zinc-500",
  "future-rest": "text-zinc-600",
};

export function ActivityCalendar({ state }: { state: AppState }) {
  const [offset, setOffset] = useState(0);
  const today = new Date();
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const gridStart = startOfWeek(month);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const todayKey = today.toDateString();

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" className="rounded-lg p-2 hover:bg-zinc-800" onClick={() => setOffset(offset - 1)}>
          <ChevronLeft />
        </button>
        <div className="font-bold capitalize">
          {MONTHS[month.getMonth()]} {month.getFullYear()}
        </div>
        <button
          type="button"
          aria-label="Mes siguiente"
          className="rounded-lg p-2 hover:bg-zinc-800 disabled:opacity-30"
          disabled={offset >= 0}
          onClick={() => setOffset(offset + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-zinc-500">
        {["L", "M", "X", "J", "V", "S", "D"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const inMonth = d.getMonth() === month.getMonth();
          const st = dayStatus(state, d, today);
          return (
            <div
              key={d.toISOString()}
              className={cx(
                "flex aspect-square items-center justify-center rounded-lg text-sm",
                inMonth ? styles[st] : "text-zinc-800",
                inMonth && d.toDateString() === todayKey && "ring-2 ring-white",
              )}
            >
              {d.getDate()}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-zinc-400">
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-lime-400" /> Entrenado</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-red-600/40" /> No cumplido</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded border border-lime-400/60" /> Programado</span>
      </div>
    </div>
  );
}
