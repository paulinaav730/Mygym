"use client";

import { useSyncExternalStore } from "react";
import { MY_EXERCISES } from "@/data/myExercises";
import { MY_ROUTINES, MY_RULES, SEED_VERSION } from "@/data/myRoutines";
import type { AppState, Settings } from "./types";
import { deepClone } from "./utils";

export const STORAGE_KEY = "mygym:v1";
const CORRUPT_KEY = "mygym:corrupt-backup";

export function defaultSettings(): Settings {
  return {
    userName: "",
    soundEnabled: true,
    vibrationEnabled: true,
    remindersEnabled: false,
    reminderTime: "18:00",
    defaultRestBetweenSetsSec: 90,
    defaultRestAfterExerciseSec: 120,
    createdAt: Date.now(),
    lastReminderDate: null,
    rules: [],
  };
}

export function emptyState(): AppState {
  return {
    version: 1,
    settings: defaultSettings(),
    routines: [],
    library: [],
    history: [],
    activeSession: null,
  };
}

/** Estado inicial con las rutinas del usuario ("Gimnasio v3"). */
export function seededState(): AppState {
  const s = emptyState();
  s.routines = deepClone(MY_ROUTINES).map((r) => ({ ...r, createdAt: Date.now() }));
  s.library = deepClone(MY_EXERCISES);
  s.settings.rules = [...MY_RULES];
  s.settings.seedVersion = SEED_VERSION;
  return s;
}

/** Completa campos faltantes (datos de versiones anteriores o importados). */
export function normalizeState(raw: Partial<AppState>): AppState {
  const base = emptyState();
  return {
    version: 1,
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    routines: Array.isArray(raw.routines) ? raw.routines : [],
    library: Array.isArray(raw.library) ? raw.library : [],
    history: Array.isArray(raw.history) ? raw.history : [],
    activeSession: raw.activeSession ?? null,
  };
}

let state: AppState | null = null;
let storageAvailable = true;
const listeners = new Set<() => void>();

function load(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = seededState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return normalizeState(JSON.parse(raw));
  } catch {
    // Datos ilegibles: se guarda una copia antes de empezar de cero para no perderlos.
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) window.localStorage.setItem(CORRUPT_KEY, raw);
    } catch {
      storageAvailable = false;
    }
    return emptyState();
  }
}

function persist(s: AppState) {
  if (!storageAvailable) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch (e) {
    console.error("No se pudo guardar en LocalStorage", e);
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        state = normalizeState(JSON.parse(e.newValue));
        emit();
      } catch {
        /* ignorar */
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getState(): AppState {
  if (!state) state = load();
  return state;
}

function getSnapshot(): AppState | null {
  return getState();
}

function getServerSnapshot(): AppState | null {
  return null;
}

/** Actualiza el estado de forma inmutable y lo persiste. */
export function update(fn: (s: AppState) => AppState) {
  const next = fn(getState());
  state = next;
  persist(next);
  emit();
}

export function replaceState(next: AppState) {
  state = next;
  persist(next);
  emit();
}

/** Devuelve null durante el render del servidor y la hidratación. */
export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function updateSettings(patch: Partial<Settings>) {
  update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}
