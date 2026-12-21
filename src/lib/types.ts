// 0 = domingo ... 6 = sábado (igual que Date.getDay())
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Ficha técnica reutilizable de un ejercicio (biblioteca). */
export interface ExerciseInfo {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  startPosition: string;
  steps: string[];
  technique: string;
  breathing: string;
  commonMistakes: string[];
  safetyTips: string[];
  /** URL de GIF, video (mp4/webm) o YouTube. Vacío = demostración pendiente. */
  demoUrl: string;
}

export interface WarmupItem {
  id: string;
  name: string;
  instructions: string;
  durationSec: number;
}

export interface StretchItem {
  id: string;
  name: string;
  muscle: string;
  instructions: string;
  durationSec: number;
  demoUrl: string;
}

export interface SetTarget {
  /** Texto libre para respetar la rutina original (ej. "12", "10-12", "al fallo"). */
  reps: string;
  /** kg. null = no definido. */
  weight: number | null;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string; // referencia a ExerciseInfo
  sets: SetTarget[];
  restBetweenSetsSec: number;
  restAfterExerciseSec: number;
  notes: string;
}

/** Ejercicios que se hacen alternados (una serie de cada uno por ronda). */
export interface CircuitConfig {
  /** Ids de RoutineExercise en el orden del circuito. */
  exerciseIds: string[];
  restBetweenExercisesSec: number;
  restAfterRoundSec: number;
}

export interface Routine {
  id: string;
  name: string;
  days: Weekday[];
  muscleGroup: string;
  estimatedMin: number;
  warmup: WarmupItem[];
  exercises: RoutineExercise[];
  stretches: StretchItem[];
  createdAt: number;
  /** Días opcionales: suman a la racha si se entrena y no la rompen si no. */
  optional?: boolean;
  circuit?: CircuitConfig | null;
}

export interface Settings {
  userName: string;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  remindersEnabled: boolean;
  reminderTime: string; // "HH:MM"
  defaultRestBetweenSetsSec: number;
  defaultRestAfterExerciseSec: number;
  createdAt: number;
  lastReminderDate: string | null;
  /** Reglas personales mostradas en Inicio. */
  rules: string[];
  /** Versión de las rutinas de fábrica aplicadas. */
  seedVersion?: number;
}

export type TimerKind = "set" | "exercise" | "activity";

export interface Timer {
  kind: TimerKind;
  label: string;
  durationMs: number;
  /** Marca temporal de fin cuando está corriendo. */
  endsAt: number;
  /** Si no es null, el temporizador está en pausa con este tiempo restante. */
  pausedRemainingMs: number | null;
  /** Ya se emitió el aviso de fin. */
  alerted: boolean;
  /** Ítem de calentamiento/estiramiento asociado (para kind=activity). */
  itemId?: string;
}

export interface SetLog {
  targetReps: string;
  targetWeight: number | null;
  weight: number | null;
  reps: number | null;
  done: boolean;
  completedAt: number | null;
}

export type Stage = "warmup" | "main" | "stretch";

export interface ActiveSession {
  id: string;
  routineId: string;
  routine: Routine; // copia de la rutina al iniciar
  date: string; // YYYY-MM-DD
  startedAt: number;
  stage: Stage;
  warmupDone: Record<string, boolean>;
  stretchDone: Record<string, boolean>;
  exerciseIndex: number;
  logs: Record<string, SetLog[]>; // por RoutineExercise.id
  exerciseDone: Record<string, boolean>;
  /** Pantalla de "ejercicio completado" pendiente de avanzar. */
  awaitingNextExercise: boolean;
  paused: boolean;
  pausedAt: number | null;
  pausedTotalMs: number;
  timer: Timer | null;
}

export type SessionStatus = "completada" | "parcial";

export interface HistoryExercise {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  completed: boolean;
  sets: SetLog[];
}

export interface HistoryEntry {
  id: string;
  routineId: string;
  routineName: string;
  date: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  status: SessionStatus;
  exercises: HistoryExercise[];
  warmupCompleted: number;
  warmupTotal: number;
  stretchCompleted: number;
  stretchTotal: number;
}

export interface AppState {
  version: 1;
  settings: Settings;
  routines: Routine[];
  library: ExerciseInfo[];
  history: HistoryEntry[];
  activeSession: ActiveSession | null;
}
