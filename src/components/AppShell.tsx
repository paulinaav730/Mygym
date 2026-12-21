"use client";

import { BarChart3, Dumbbell, History, Home, ListChecks, Settings, Timer as TimerIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { beep, showNotification, unlockAudio, vibrate } from "@/lib/alerts";
import { routinesForDay } from "@/lib/routines";
import { getState, updateSettings, useAppState } from "@/lib/store";
import { trainedDates } from "@/lib/stats";
import type { Weekday } from "@/lib/types";
import { cx, dateKey, formatTimer } from "@/lib/utils";
import { markTimerAlerted, timerRemaining } from "@/lib/workout";
import { useNow } from "./ui";

const NAV = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/rutinas", label: "Rutinas", icon: ListChecks },
  { href: "/entrenar", label: "Entrenar", icon: Dumbbell },
  { href: "/progreso", label: "Progreso", icon: BarChart3 },
  { href: "/historial", label: "Historial", icon: History },
  { href: "/ajustes", label: "Ajustes", icon: Settings },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

function BottomNav() {
  const path = usePathname();
  const s = useAppState();
  const training = !!s?.activeSession;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-2xl grid-cols-6">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={cx(
                  "relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold",
                  active ? "text-lime-400" : "text-zinc-400",
                )}
              >
                <Icon size={22} />
                {label}
                {href === "/entrenar" && training && (
                  <span className="absolute right-3 top-1.5 h-2.5 w-2.5 rounded-full bg-lime-400" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Vigila el temporizador desde cualquier sección y emite el aviso al terminar. */
function TimerWatcher() {
  const s = useAppState();
  const now = useNow(250);
  const timer = s?.activeSession?.timer ?? null;
  const paused = !!s?.activeSession?.paused;

  useEffect(() => {
    if (!timer || timer.alerted || paused) return;
    if (timerRemaining(timer, now) > 0) return;
    markTimerAlerted();
    const settings = getState().settings;
    if (settings.soundEnabled) beep();
    if (settings.vibrationEnabled) vibrate();
    if (document.visibilityState === "hidden") {
      void showNotification("MY GYM", `${timer.label}: ¡tiempo cumplido!`);
    }
  }, [timer, now, paused]);

  return null;
}

/** Recordatorio diario mientras la app está abierta (no hay push con la app cerrada). */
function ReminderWatcher() {
  const s = useAppState();
  const now = useNow(30000);
  useEffect(() => {
    if (!s || !s.settings.remindersEnabled) return;
    const d = new Date(now);
    const today = dateKey(d);
    if (s.settings.lastReminderDate === today) return;
    const [hh, mm] = s.settings.reminderTime.split(":").map(Number);
    if (d.getHours() * 60 + d.getMinutes() < hh * 60 + mm) return;
    const routines = routinesForDay(s, d.getDay() as Weekday).filter((r) => !r.optional);
    if (!routines.length || trainedDates(s).has(today) || s.activeSession) return;
    updateSettings({ lastReminderDate: today });
    void showNotification("MY GYM · Hora de entrenar", `Hoy toca: ${routines.map((r) => r.name).join(", ")}`);
  }, [s, now]);
  return null;
}

function MiniTimer() {
  const s = useAppState();
  const path = usePathname();
  const now = useNow(250);
  const t = s?.activeSession?.timer;
  if (!t || path.startsWith("/entrenar")) return null;
  const rem = timerRemaining(t, now);
  return (
    <Link
      href="/entrenar"
      className={cx(
        "fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center justify-between rounded-xl px-4 py-3 font-bold shadow-lg",
        rem <= 0 ? "animate-pulse bg-lime-400 text-black" : "bg-sky-600 text-white",
      )}
    >
      <span className="flex items-center gap-2">
        <TimerIcon size={20} /> {t.label}
      </span>
      <span className="font-mono text-xl tabular-nums">{rem <= 0 ? "¡LISTO!" : formatTimer(rem)}</span>
    </Link>
  );
}

function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((e) => {
      console.warn("Service worker no registrado", e);
    });
  }, []);
  useEffect(() => {
    // El navegador solo permite sonido tras una interacción: se desbloquea al primer toque.
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-36 pt-[calc(1rem+env(safe-area-inset-top))]">
        {children}
      </main>
      <MiniTimer />
      <BottomNav />
      <TimerWatcher />
      <ReminderWatcher />
      <ServiceWorker />
    </>
  );
}
