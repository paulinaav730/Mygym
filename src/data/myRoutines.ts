/**
 * Rutinas del usuario ("Gimnasio v3"), transcritas sin alterar ejercicios, orden,
 * series ni repeticiones. Los pesos no fueron proporcionados: quedan vacíos (null).
 *
 * DESCANSOS (confirmados por el usuario):
 *  - Entre series: compuestos 90 s (120 s en hip thrust con barra, peso muerto rumano
 *    con barra y sentadilla), aislados 60 s, abdomen 45 s.
 *  - Entre ejercicios: 120 s.
 *  - Viernes en circuito (hip thrust → remo en T → press de pecho, 3 rondas):
 *    30 s entre ejercicios y 90 s al terminar cada ronda.
 *  Todos son editables en la app.
 */
import type { Routine, RoutineExercise, StretchItem, WarmupItem, Weekday } from "@/lib/types";

export const REST = {
  compoundSets: 90,
  heavyCompoundSets: 120,
  isolatedSets: 60,
  absSets: 45,
  betweenExercises: 120,
};

type Kind = "Compuesto" | "Compuesto · en circuito" | "Aislado" | "Abdomen" | "Cardio";

/** Compuestos con 2 min de descanso entre series. */
const HEAVY = new Set(["ex-hip-thrust-barra", "ex-peso-muerto-rumano", "ex-sentadilla"]);

/** Versión de las rutinas de fábrica: se incrementa cuando cambian por pedido del usuario. */
export const SEED_VERSION = 2;

function ex(id: string, exerciseId: string, kind: Kind, sets: number, reps: string, notes = ""): RoutineExercise {
  const restSets =
    kind === "Cardio"
      ? 0
      : kind === "Aislado"
        ? REST.isolatedSets
        : kind === "Abdomen"
          ? REST.absSets
          : HEAVY.has(exerciseId)
            ? REST.heavyCompoundSets
            : REST.compoundSets;
  return {
    id,
    exerciseId,
    sets: Array.from({ length: sets }, () => ({ reps, weight: null })),
    restBetweenSetsSec: restSets,
    restAfterExerciseSec: kind === "Cardio" ? 0 : REST.betweenExercises,
    notes: [kind, notes].filter(Boolean).join(" · "),
  };
}

/* ------------------------------ Calentamientos ------------------------------ */

function warmupA(prefix: string, firstExercise: string): WarmupItem[] {
  return [
    { id: `${prefix}-wa1`, name: "Caminadora o bici suave", instructions: "5 min", durationSec: 300 },
    { id: `${prefix}-wa2`, name: "Círculos de cadera", instructions: "10 por lado", durationSec: 0 },
    { id: `${prefix}-wa3`, name: "Balanceo de pierna adelante/atrás", instructions: "10 por pierna", durationSec: 0 },
    { id: `${prefix}-wa4`, name: "Sentadilla profunda con pausa", instructions: "8 (2 s abajo)", durationSec: 0 },
    { id: `${prefix}-wa5`, name: "Puente de glúteo sin peso", instructions: "15 (aprieta 2 s arriba)", durationSec: 0 },
    { id: `${prefix}-wa6`, name: "Caminata lateral con banda", instructions: "10 pasos por lado", durationSec: 0 },
    { id: `${prefix}-wa7`, name: "Bisagra de cadera sin peso", instructions: "10", durationSec: 0 },
    { id: `${prefix}-wa8`, name: "2 series ligeras del primer ejercicio", instructions: `Primer ejercicio de hoy: ${firstExercise}`, durationSec: 0 },
  ];
}

function warmupB(prefix: string, firstExercise: string): WarmupItem[] {
  return [
    { id: `${prefix}-wb1`, name: "Elíptica o remo suave", instructions: "5 min", durationSec: 300 },
    { id: `${prefix}-wb2`, name: "Círculos de brazos", instructions: "10 adelante / 10 atrás", durationSec: 0 },
    { id: `${prefix}-wb3`, name: "Gato-camello", instructions: "10", durationSec: 0 },
    { id: `${prefix}-wb4`, name: "Rotación de pecho en cuadrupedia", instructions: "8 por lado", durationSec: 0 },
    { id: `${prefix}-wb5`, name: "Pull apart con banda", instructions: "15", durationSec: 0 },
    { id: `${prefix}-wb6`, name: "Face pull ligero", instructions: "12", durationSec: 0 },
    { id: `${prefix}-wb7`, name: "Retracción escapular", instructions: "10", durationSec: 0 },
    { id: `${prefix}-wb8`, name: "2 series ligeras del primer ejercicio", instructions: `Primer ejercicio de hoy: ${firstExercise}`, durationSec: 0 },
  ];
}

/* ------------------------------ Estiramientos ------------------------------ */

const STRETCH_RULE = "30 s cada uno, sin rebotar. Tensión sí, dolor no.";

function stretchA(prefix: string): StretchItem[] {
  const s = (n: number, name: string, muscle: string, dose: string, sec = 30): StretchItem => ({
    id: `${prefix}-sa${n}`,
    name,
    muscle,
    instructions: `${dose}. ${STRETCH_RULE}`,
    durationSec: sec,
    demoUrl: "",
  });
  return [
    s(1, "Figura 4 acostada", "Glúteo (piriforme)", "30 s por lado"),
    s(2, "Glúteo cruzado sentada", "Glúteo", "30 s por lado"),
    s(3, "Femoral con banda o toalla", "Isquiotibiales (femoral)", "30 s por pierna"),
    s(4, "Cuádriceps de pie", "Cuádriceps", "30 s por pierna"),
    s(5, "Flexor de cadera en zancada", "Flexores de cadera", "30 s por lado"),
    s(6, "Mariposa sentada", "Aductores", "30 s"),
    s(7, "Pantorrilla en pared", "Pantorrilla (gemelos y sóleo)", "30 s por pierna"),
  ];
}

function stretchB(prefix: string): StretchItem[] {
  const s = (n: number, name: string, muscle: string, dose: string, sec = 30): StretchItem => ({
    id: `${prefix}-sb${n}`,
    name,
    muscle,
    instructions: `${dose}. ${STRETCH_RULE}`,
    durationSec: sec,
    demoUrl: "",
  });
  return [
    s(1, "Postura del niño con brazos estirados", "Dorsal ancho y espalda baja", "30 s"),
    s(2, "Pecho en marco de puerta", "Pectoral", "30 s por lado"),
    s(3, "Brazo cruzado", "Hombro (deltoides posterior)", "30 s por lado"),
    s(4, "Tríceps detrás de la cabeza", "Tríceps", "30 s por brazo"),
    s(5, "Cuello de lado", "Cuello (trapecio superior)", "20 s por lado", 20),
    s(6, "Cobra suave", "Abdomen y columna", "20–30 s", 30),
  ];
}

/* ------------------------------ Rutinas ------------------------------ */

const base = { estimatedMin: 75, createdAt: 0 };

const lunes: Routine = {
  ...base,
  id: "r-lunes",
  name: "Lunes – Glúteo + Pierna",
  days: [1 as Weekday],
  muscleGroup: "Glúteo + Pierna",
  warmup: warmupA("lun", "Hip thrust con barra"),
  exercises: [
    ex("lun-1", "ex-hip-thrust-barra", "Compuesto", 4, "10–12"),
    ex("lun-2", "ex-sentadilla", "Compuesto", 3, "10"),
    ex("lun-3", "ex-prensa-pies-altos", "Compuesto", 3, "12"),
    ex("lun-4", "ex-abduccion-maquina", "Aislado", 3, "15"),
    ex("lun-5", "ex-pantorrilla", "Aislado", 3, "15"),
    ex("lun-6", "ex-caminata-inclinada", "Cardio", 1, "20–25 min", "8–12 %, 4,5–5,5 km/h, sin agarrarte"),
  ],
  stretches: stretchA("lun"),
};

const martes: Routine = {
  ...base,
  id: "r-martes",
  name: "Martes – Espalda + Bíceps + Abdomen",
  days: [2 as Weekday],
  muscleGroup: "Espalda + Bíceps + Abdomen",
  warmup: warmupB("mar", "Remo con barra"),
  exercises: [
    ex("mar-1", "ex-remo-barra", "Compuesto", 4, "10"),
    ex("mar-2", "ex-remo-mancuerna", "Compuesto", 3, "12 por brazo"),
    ex("mar-3", "ex-pullover-mancuerna", "Aislado", 3, "15"),
    ex("mar-4", "ex-face-pull-polea", "Aislado", 3, "15"),
    ex("mar-5", "ex-curl-biceps", "Aislado", 3, "12"),
    ex("mar-6", "ex-dead-bug", "Abdomen", 3, "10 por lado"),
    ex("mar-7", "ex-plancha-lateral", "Abdomen", 3, "30 s por lado"),
    ex("mar-8", "ex-eliptica", "Cardio", 1, "20–25 min", "Ritmo constante, resistencia media"),
  ],
  stretches: stretchB("mar"),
};

const miercoles: Routine = {
  ...base,
  id: "r-miercoles",
  name: "Miércoles – Glúteo + Femoral",
  days: [3 as Weekday],
  muscleGroup: "Glúteo + Femoral",
  warmup: warmupA("mie", "Peso muerto rumano con barra"),
  exercises: [
    ex("mie-1", "ex-peso-muerto-rumano", "Compuesto", 4, "10"),
    ex("mie-2", "ex-bulgara-mancuernas", "Compuesto", 3, "10 por pierna"),
    ex("mie-3", "ex-hiperextension-45", "Aislado", 3, "12–15"),
    ex("mie-4", "ex-curl-femoral", "Aislado", 3, "12"),
    ex("mie-5", "ex-abduccion-maquina", "Aislado", 3, "15"),
    ex("mie-6", "ex-bici-suave", "Cardio", 1, "20 min", "Resistencia baja o media"),
  ],
  stretches: stretchA("mie"),
};

const jueves: Routine = {
  ...base,
  id: "r-jueves",
  name: "Jueves – Pecho + Hombro + Tríceps + Abdomen",
  days: [4 as Weekday],
  muscleGroup: "Pecho + Hombro + Tríceps + Abdomen",
  warmup: warmupB("jue", "Press de pecho con mancuernas"),
  exercises: [
    ex("jue-1", "ex-press-pecho-mancuernas", "Compuesto", 3, "12"),
    ex("jue-2", "ex-press-inclinado", "Compuesto", 3, "12"),
    ex("jue-3", "ex-press-militar-mancuernas", "Compuesto", 3, "10"),
    ex("jue-4", "ex-pajaros-mancuernas", "Aislado", 3, "15"),
    ex("jue-5", "ex-extension-triceps", "Aislado", 3, "12"),
    ex("jue-6", "ex-crunch-inverso", "Abdomen", 3, "10"),
    ex("jue-7", "ex-pallof-press", "Abdomen", 3, "10 por lado"),
    ex("jue-8", "ex-bici-intervalos", "Cardio", 1, "20 min", "5 min suave + 10 rondas (30 s rápido / 60 s suave) + 5 min suave"),
  ],
  stretches: stretchB("jue"),
};

const viernes: Routine = {
  ...base,
  id: "r-viernes",
  name: "Viernes – Full Body + Abdomen + Cardio largo",
  days: [5 as Weekday],
  muscleGroup: "Full Body + Abdomen",
  estimatedMin: 80,
  circuit: { exerciseIds: ["vie-1", "vie-2", "vie-3"], restBetweenExercisesSec: 30, restAfterRoundSec: 90 },
  warmup: warmupA("vie", "Hip thrust o puente de glúteo"),
  exercises: [
    ex("vie-1", "ex-hip-thrust-o-puente", "Compuesto · en circuito", 3, "15"),
    ex("vie-2", "ex-remo-t", "Compuesto · en circuito", 3, "12"),
    ex("vie-3", "ex-press-pecho", "Compuesto · en circuito", 3, "12"),
    ex("vie-4", "ex-elevaciones-piernas", "Abdomen", 3, "10", "Rodillas dobladas al inicio"),
    ex("vie-5", "ex-plancha", "Abdomen", 3, "30–45 s"),
    ex("vie-6", "ex-cardio-largo", "Cardio", 1, "30–40 min"),
  ],
  stretches: stretchA("vie"),
};

const FLEX_RULE = "Tensión sí, dolor no.";

function flex(n: number, name: string, muscle: string, dose: string, sec: number): StretchItem {
  return { id: `flex-${n}`, name, muscle, instructions: `${dose}. ${FLEX_RULE}`, durationSec: sec, demoUrl: "" };
}

const flexibilidad: Routine = {
  ...base,
  id: "r-flexibilidad",
  name: "Sábado y Domingo – Descanso + Flexibilidad",
  // Días opcionales: suman a la racha si se entrena, no la rompen si no.
  days: [6 as Weekday, 0 as Weekday],
  optional: true,
  muscleGroup: "Flexibilidad",
  estimatedMin: 25,
  warmup: [{ id: "flex-w1", name: "Calor antes de estirar", instructions: "5 min de calor antes", durationSec: 300 }],
  exercises: [ex("flex-c1", "ex-caminata-suave", "Cardio", 1, "")],
  stretches: [
    flex(1, "Pinza sentada", "Isquiotibiales y espalda baja", "3 series de 45–60 s", 60),
    flex(2, "Femoral acostada con banda", "Isquiotibiales (femoral)", "2 series de 60 s por pierna", 60),
    flex(3, "Zancada baja rodilla al piso", "Flexores de cadera", "2 series de 60 s por lado", 60),
    flex(4, "Paloma", "Glúteo y rotadores de cadera", "2 series de 60 s por lado", 60),
    flex(5, "Mariposa sentada", "Aductores", "3 series de 45 s", 45),
    flex(6, "Straddle (piernas abiertas al frente)", "Aductores e isquiotibiales", "3 series de 45 s", 45),
    flex(7, "Sentadilla profunda con pausa", "Cadera y tobillos", "2 series de 45 s", 45),
    flex(8, "Gato-camello", "Columna", "10 lentos", 0),
    flex(9, "Puente o cobra", "Columna y abdomen", "3 series de 30 s", 30),
    flex(10, "Postura del niño", "Espalda y dorsal ancho", "2 series de 60 s", 60),
    flex(11, "Pecho en pared", "Pectoral", "2 series de 45 s por lado", 45),
  ],
};

export const MY_ROUTINES: Routine[] = [lunes, martes, miercoles, jueves, viernes, flexibilidad];

export const MY_RULES: string[] = [
  "8.000–10.000 pasos todos los días",
  "Peso: las últimas 2 repeticiones deben costar, sin perder técnica",
  "Sube el peso cuando completes todas las repeticiones fácil",
  "Hiperextensión: espalda alta un poco redondeada, sin arquear al final",
  "Cardio normal: poder hablar, pero no cantar",
  "Estirar: tensión sí, dolor no",
  "Comer un poco menos de lo que gastas, proteína en cada comida, dormir bien",
  "Mantener la rutina 8–12 semanas antes de juzgar resultados",
];

export const MY_ROUTINE_ORDER =
  "Calentamiento → Compuestos → Aislados → Abdomen → Cardio → Estiramiento";
