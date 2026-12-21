"use client";

import { CalendarDays, Coffee, Flame, Play, Trophy, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ActivityCalendar } from "@/components/Calendar";
import { Button, Card, Empty, Loading, ProgressBar } from "@/components/ui";
import { SEED_VERSION } from "@/data/myRoutines";
import { restoreMyRoutines, routinesForDay } from "@/lib/routines";
import { useAppState } from "@/lib/store";
import { computeStreaks, nextScheduled, totalCompleted, trainedDates, weekSummary } from "@/lib/stats";
import type { Weekday } from "@/lib/types";
import { dateKey, formatLongDate, WEEKDAYS_LONG } from "@/lib/utils";
import { startWorkout } from "@/lib/workout";

function greeting(h: number) {
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card className="flex flex-col gap-1 p-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-zinc-400">
        {icon}
        {label}
      </div>
      <div className="text-3xl font-black">{value}</div>
    </Card>
  );
}

export default function Dashboard() {
  const s = useAppState();
  const router = useRouter();
  if (!s) return <Loading />;

  const now = new Date();
  const today = routinesForDay(s, now.getDay() as Weekday);
  const doneToday = trainedDates(s).has(dateKey(now));
  const streaks = computeStreaks(s, now);
  const week = weekSummary(s, now);
  const next = nextScheduled(s, now);
  const active = s.activeSession;

  const start = (id: string) => {
    if (startWorkout(id)) router.push("/entrenar");
  };

  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-sm text-zinc-400">{formatLongDate(now)}</p>
        <h1 className="text-3xl font-black tracking-tight">
          {greeting(now.getHours())}
          {s.settings.userName ? `, ${s.settings.userName}` : ""} 💪
        </h1>
      </header>

      {(s.settings.seedVersion ?? 1) < SEED_VERSION && (
        <Card className="border-sky-500/60">
          <p className="font-bold">Actualización de tus rutinas disponible</p>
          <p className="mb-3 text-sm text-zinc-400">
            Descansos confirmados, circuito del viernes, implementos, duraciones y flexibilidad opcional en fin de semana. Reemplaza tus
            6 rutinas de fábrica (conserva historial, otras rutinas y demostraciones).
          </p>
          <Button variant="primary" className="w-full" onClick={restoreMyRoutines}>
            Aplicar actualización
          </Button>
        </Card>
      )}

      {active ? (
        <Card className="border-lime-400/60">
          <p className="text-xs font-bold uppercase text-lime-400">Entrenamiento en curso</p>
          <p className="mb-3 text-xl font-bold">{active.routine.name}</p>
          <Button variant="primary" size="xl" className="w-full" onClick={() => router.push("/entrenar")}>
            <Play /> CONTINUAR ENTRENAMIENTO
          </Button>
        </Card>
      ) : s.routines.length === 0 ? (
        <Empty>
          <p className="mb-3">Aún no tienes rutinas.</p>
          <Link href="/rutinas" className="font-bold text-lime-400 underline">
            Crear mi primera rutina
          </Link>
        </Empty>
      ) : today.length ? (
        <Card>
          <p className="text-xs font-bold uppercase text-zinc-400">Rutina de hoy</p>
          {today.map((r) => (
            <div key={r.id} className="mt-2">
              <p className="text-xl font-bold">{r.name}</p>
              {r.optional && <p className="text-xs font-bold uppercase text-sky-400">Opcional · suma a la racha, no la rompe</p>}
              <p className="mb-3 text-sm text-zinc-400">
                {r.muscleGroup || "—"} · {r.exercises.length} ejercicios · ~{r.estimatedMin} min
              </p>
              <Button variant="primary" size="xl" className="w-full" onClick={() => start(r.id)}>
                <Play /> INICIAR ENTRENAMIENTO
              </Button>
            </div>
          ))}
          {doneToday && (
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-lime-400">
              <CheckCircle2 size={18} /> Ya entrenaste hoy. ¡Bien hecho!
            </p>
          )}
        </Card>
      ) : (
        <Card>
          <div className="flex items-center gap-3">
            <Coffee className="text-sky-400" size={32} />
            <div>
              <p className="text-xl font-bold">Hoy es día de descanso</p>
              <p className="text-sm text-zinc-400">Descanso programado. Recuperarte también es entrenar.</p>
            </div>
          </div>
          <Link href="/entrenar" className="mt-3 block text-sm font-semibold text-lime-400 underline">
            Entrenar de todos modos
          </Link>
        </Card>
      )}

      {next && (
        <Card className="flex items-center gap-3">
          <CalendarDays className="text-lime-400" />
          <div>
            <p className="text-xs font-bold uppercase text-zinc-400">Próximo entrenamiento</p>
            <p className="font-bold">
              {WEEKDAYS_LONG[next.date.getDay()]} {next.date.getDate()} · {next.routine.name}
            </p>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat icon={<CalendarDays size={14} />} label="Esta semana" value={`${week.trainedDays} ${week.trainedDays === 1 ? "día" : "días"}`} />
        <Stat icon={<Flame size={14} />} label="Racha actual" value={streaks.current} />
        <Stat icon={<Trophy size={14} />} label="Récord racha" value={streaks.best} />
        <Stat icon={<CheckCircle2 size={14} />} label="Completados" value={totalCompleted(s)} />
      </div>

      <Card>
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-bold">Progreso semanal</span>
          <span className="text-zinc-400">
            {week.scheduledDone}/{week.scheduled} programados · {week.percent}%
          </span>
        </div>
        <ProgressBar value={week.percent} />
      </Card>

      {s.settings.rules?.length > 0 && (
        <Card>
          <details>
            <summary className="cursor-pointer font-bold">Mis reglas</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-300">
              {s.settings.rules.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </details>
        </Card>
      )}

      <Card>
        <p className="mb-2 font-bold">Calendario de actividad</p>
        <ActivityCalendar state={s} />
      </Card>
    </div>
  );
}
