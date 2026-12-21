import { normalizeState } from "./store";
import type { AppState } from "./types";

export const BACKUP_APP_ID = "my-gym";

export function buildBackup(s: AppState): string {
  return JSON.stringify(
    { app: BACKUP_APP_ID, version: 1, exportedAt: new Date().toISOString(), data: s },
    null,
    2,
  );
}

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown) => typeof v === "string";
const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const isNumOrNull = (v: unknown) => v === null || isNum(v);
const isStrArr = (v: unknown) => Array.isArray(v) && v.every(isStr);

function check(cond: boolean, msg: string, errors: string[]) {
  if (!cond) errors.push(msg);
}

function validateRoutine(r: unknown, i: number, errors: string[]) {
  const p = `Rutina #${i + 1}`;
  if (!isObj(r)) return errors.push(`${p}: formato inválido`);
  check(isStr(r.id) && isStr(r.name), `${p}: falta id o nombre`, errors);
  check(
    Array.isArray(r.days) && r.days.every((d) => isNum(d) && (d as number) >= 0 && (d as number) <= 6),
    `${p}: días inválidos`,
    errors,
  );
  for (const key of ["warmup", "exercises", "stretches"]) {
    check(Array.isArray(r[key]), `${p}: falta la lista "${key}"`, errors);
  }
  if (Array.isArray(r.exercises)) {
    r.exercises.forEach((e, j) => {
      const q = `${p}, ejercicio #${j + 1}`;
      if (!isObj(e)) return errors.push(`${q}: formato inválido`);
      check(isStr(e.id) && isStr(e.exerciseId), `${q}: falta id`, errors);
      check(
        Array.isArray(e.sets) &&
          e.sets.every((st) => isObj(st) && isStr(st.reps) && isNumOrNull(st.weight)),
        `${q}: series inválidas`,
        errors,
      );
      check(isNum(e.restBetweenSetsSec) && isNum(e.restAfterExerciseSec), `${q}: descansos inválidos`, errors);
    });
  }
}

function validateHistory(h: unknown, i: number, errors: string[]) {
  const p = `Historial #${i + 1}`;
  if (!isObj(h)) return errors.push(`${p}: formato inválido`);
  check(isStr(h.id) && isStr(h.date) && /^\d{4}-\d{2}-\d{2}$/.test(h.date as string), `${p}: fecha inválida`, errors);
  check(isNum(h.startedAt) && isNum(h.endedAt), `${p}: horas inválidas`, errors);
  check(Array.isArray(h.exercises), `${p}: faltan ejercicios`, errors);
}

function validateLibrary(x: unknown, i: number, errors: string[]) {
  const p = `Ejercicio de biblioteca #${i + 1}`;
  if (!isObj(x)) return errors.push(`${p}: formato inválido`);
  check(isStr(x.id) && isStr(x.name), `${p}: falta id o nombre`, errors);
  for (const k of ["primaryMuscles", "secondaryMuscles", "steps", "commonMistakes", "safetyTips"]) {
    if (x[k] !== undefined) check(isStrArr(x[k]), `${p}: "${k}" debe ser lista de textos`, errors);
  }
}

export interface ImportResult {
  ok: boolean;
  errors: string[];
  state?: AppState;
  summary?: string;
}

export function parseBackup(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["El archivo no es un JSON válido."] };
  }
  if (!isObj(json) || json.app !== BACKUP_APP_ID || !isObj(json.data)) {
    return { ok: false, errors: ["El archivo no es un respaldo de MY GYM."] };
  }
  const d = json.data;
  const errors: string[] = [];
  check(Array.isArray(d.routines), "Faltan las rutinas.", errors);
  check(Array.isArray(d.library), "Falta la biblioteca de ejercicios.", errors);
  check(Array.isArray(d.history), "Falta el historial.", errors);
  check(d.settings === undefined || isObj(d.settings), "Configuración inválida.", errors);
  if (Array.isArray(d.routines)) d.routines.forEach((r, i) => validateRoutine(r, i, errors));
  if (Array.isArray(d.library)) d.library.forEach((r, i) => validateLibrary(r, i, errors));
  if (Array.isArray(d.history)) d.history.forEach((r, i) => validateHistory(r, i, errors));

  if (errors.length === 0 && Array.isArray(d.library) && Array.isArray(d.routines)) {
    const ids = new Set((d.library as Rec[]).map((l) => l.id));
    (d.routines as Rec[]).forEach((r) =>
      (r.exercises as Rec[]).forEach((e) => {
        if (!ids.has(e.exerciseId)) errors.push(`La rutina "${r.name}" usa un ejercicio que no está en la biblioteca.`);
      }),
    );
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 12) };

  const state = normalizeState(d as Partial<AppState>);
  // Una sesión activa importada no debe tener temporizadores con marcas antiguas en curso.
  if (state.activeSession?.timer) state.activeSession.timer = null;
  return {
    ok: true,
    errors: [],
    state,
    summary: `${state.routines.length} rutinas, ${state.library.length} ejercicios, ${state.history.length} entrenamientos en historial.`,
  };
}
