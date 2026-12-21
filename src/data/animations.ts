/**
 * Animaciones esquemáticas propias (figura simple) de cada ejercicio de la biblioteca.
 * Vista lateral con la figura mirando a la derecha, salvo donde se indica vista frontal.
 * Son un esquema del patrón de movimiento, no un video de técnica.
 */
import type { Anim, Limb, P, Pose } from "@/lib/figure";

const abs = (p: P, bend: 1 | -1 = -1, foot?: number): Limb => ({ to: { abs: p }, bend, foot });
const rel = (p: P, bend: 1 | -1 = 1): Limb => ({ to: { rel: p }, bend });
const fromHip = (p: P, bend: 1 | -1 = 1): Limb => ({ to: { rel: p, from: "hip" }, bend });
const polar = (ang: number, dist: number, bend: 1 | -1 = 1): Limb => ({ to: { polar: [ang, dist] }, bend });
const polarLeg = (ang: number, dist: number, foot?: number, bend: 1 | -1 = -1): Limb => ({ to: { polar: [ang, dist] }, bend, foot });
const relLeg = (p: P, bend: 1 | -1 = -1, foot?: number): Limb => ({ to: { rel: p }, bend, foot });

/* ------------------------------ Ciclos generados ------------------------------ */

function walk(duration: number, lean = 0, props: Anim["props"] = [], cue = ""): Anim {
  return {
    duration,
    mode: "loop",
    props,
    cue,
    frame: (t) => {
      const f = 2 * Math.PI * t;
      const leg = (ph: number): Limb => {
        const s = Math.sin(f + ph);
        const c = Math.cos(f + ph);
        const lift = c > 0 ? 9 * c : 0;
        return abs([130 + 24 * s, 194 - lift], -1, c > 0 ? 15 * c : 0);
      };
      const arm = (ph: number): Limb => rel([-20 * Math.sin(f + ph), 55], 1);
      const s2 = Math.sin(f) ** 2;
      const pose: Pose = {
        hip: [130 + lean * 0.3, 106 + 3 * s2],
        torso: -88 + lean,
        legs: [leg(0), leg(Math.PI)],
        arms: [arm(0), arm(Math.PI)],
      };
      return pose;
    },
  };
}

function bike(duration: number, cue: string): Anim {
  const c: P = [142, 172];
  const r = 17;
  return {
    duration,
    mode: "loop",
    cue,
    props: [
      { kind: "rect", x: 86, y: 192, w: 116, h: 6 },
      { kind: "line", from: [106, 124], to: [128, 190], w: 6 },
      { kind: "line", from: [176, 96], to: [160, 190], w: 6 },
      { kind: "line", from: [96, 120], to: [118, 120], w: 6 },
      { kind: "circle", c: [180, 168], r: 16, fill: true },
      { kind: "circle", c, r },
    ],
    frame: (t) => {
      const f = 2 * Math.PI * t;
      return {
        hip: [108, 116],
        torso: -55,
        legs: [
          abs([c[0] + r * Math.cos(f), c[1] + r * Math.sin(f)], -1, 10),
          abs([c[0] - r * Math.cos(f), c[1] - r * Math.sin(f)], -1, 10),
        ],
        arms: [abs([176, 96], 1), abs([176, 96], 1)],
      };
    },
  };
}

function elliptical(): Anim {
  return {
    duration: 1.6,
    mode: "loop",
    cue: "Empuja con todo el pie, torso erguido.",
    props: [
      { kind: "rect", x: 70, y: 190, w: 140, h: 8 },
      { kind: "line", from: "hand2", to: [182, 186], w: 5 },
      { kind: "line", from: "hand", to: [182, 186], w: 5 },
    ],
    frame: (t) => {
      const f = 2 * Math.PI * t;
      return {
        hip: [124, 96],
        torso: -88,
        legs: [abs([128 + 22 * Math.cos(f), 182 + 6 * Math.sin(f)], -1, 0), abs([128 - 22 * Math.cos(f), 182 - 6 * Math.sin(f)], -1, 0)],
        arms: [abs([152 - 12 * Math.cos(f), 94], 1), abs([152 + 12 * Math.cos(f), 94], 1)],
      };
    },
  };
}

/* ------------------------------ Animaciones ------------------------------ */

export const ANIMATIONS: Record<string, Anim> = {
  /* ---------- Glúteo / pierna ---------- */
  "ex-sentadilla": {
    duration: 3,
    cue: "Cadera atrás y abajo, rodillas siguiendo los pies, pecho arriba.",
    props: [{ kind: "barbell", at: "shoulder", off: [-13, 3] }],
    keys: [
      { hip: [130, 104], torso: -90, legs: [abs([130, 194])], arms: [rel([-6, 4], -1)] },
      { hip: [103, 154], torso: -50, legs: [abs([130, 194])], arms: [rel([-6, 4], -1)] },
    ],
  },
  "ex-hip-thrust-barra": {
    duration: 3,
    cue: "Escápulas en el banco, empuja con los talones y aprieta el glúteo arriba.",
    props: [
      { kind: "rect", x: 30, y: 152, w: 58, h: 48 },
      { kind: "barbell", at: "hip", off: [2, -14] },
    ],
    keys: [
      { hip: [138, 181], torso: -143, legs: [abs([192, 194])], arms: [fromHip([0, -12], 1)] },
      { hip: [150, 146], torso: 180, legs: [abs([192, 194])], arms: [fromHip([0, -12], 1)] },
    ],
  },
  "ex-hip-thrust-o-puente": {
    duration: 3,
    cue: "Empuja con los talones y sube la cadera hasta alinear rodillas, cadera y hombros.",
    keys: [
      { hip: [128, 190], torso: 180, head: 180, legs: [abs([172, 194])], arms: [abs([126, 197], -1)] },
      { hip: [120, 161], torso: 150, head: 180, legs: [abs([172, 194])], arms: [abs([126, 197], -1)] },
    ],
  },
  "ex-prensa-pies-altos": {
    duration: 3,
    cue: "Pies altos y abiertos; baja controlando sin despegar la cadera.",
    props: [
      { kind: "line", from: [100, 198], to: [236, 102], w: 6 },
      { kind: "line", from: [100, 170], to: [44, 140], w: 9 },
      { kind: "line", from: [80, 172], to: [120, 172], w: 7 },
      { kind: "plate", at: "ankle", angle: 55, len: 24 },
    ],
    keys: [
      { hip: [92, 160], torso: -150, legs: [abs([162, 112], -1, -125)], arms: [abs([104, 170], 1)] },
      { hip: [92, 160], torso: -150, legs: [abs([124, 136], -1, -125)], arms: [abs([104, 170], 1)] },
    ],
  },
  "ex-abduccion-maquina": {
    duration: 2.6,
    hipW: 9,
    shoulderW: 15,
    dims: { thigh: 18, foot: 4 },
    cue: "Vista de frente: abre las piernas empujando con las rodillas y regresa lento.",
    props: [
      { kind: "rect", x: 112, y: 70, w: 36, h: 70 },
      { kind: "rect", x: 106, y: 140, w: 48, h: 8 },
      { kind: "pad", at: "knee", off: [7, 0] },
      { kind: "pad", at: "knee2", off: [-7, 0] },
      { kind: "handle", at: "hand" },
      { kind: "handle", at: "hand2" },
    ],
    keys: [
      { hip: [130, 136], torso: -90, legs: [abs([138, 196], -1, 90), abs([122, 196], 1, 90)], arms: [abs([158, 130], -1), abs([102, 130], 1)] },
      { hip: [130, 136], torso: -90, legs: [abs([170, 190], -1, 90), abs([90, 190], 1, 90)], arms: [abs([158, 130], -1), abs([102, 130], 1)] },
    ],
  },
  "ex-pantorrilla": {
    duration: 2.4,
    cue: "Baja el talón para estirar y sube en puntas con pausa arriba.",
    props: [
      { kind: "rect", x: 133, y: 186, w: 40, h: 14 },
      { kind: "pad", at: "shoulder", off: [7, 2], r: 7 },
    ],
    keys: [
      { hip: [128, 101], torso: -90, legs: [abs([128, 190], -1, -18)], arms: [rel([4, 56])] },
      { hip: [124, 85], torso: -90, legs: [abs([124, 174], -1, 52)], arms: [rel([4, 56])] },
    ],
  },
  "ex-peso-muerto-rumano": {
    duration: 3.4,
    cue: "Bisagra de cadera: la cadera va atrás, la barra baja pegada a las piernas, espalda neutra.",
    props: [{ kind: "barbell", at: "hand" }],
    keys: [
      { hip: [127, 105], torso: -90, legs: [abs([130, 194])], arms: [rel([1, 58])] },
      { hip: [104, 112], torso: -12, legs: [abs([130, 194])], arms: [rel([0, 58])] },
    ],
  },
  "ex-bulgara-mancuernas": {
    duration: 3,
    cue: "Pie trasero en el banco; baja con la rodilla de adelante alineada con el pie.",
    props: [
      { kind: "rect", x: 24, y: 158, w: 56, h: 42 },
      { kind: "dumbbell", at: "hand" },
      { kind: "dumbbell", at: "hand2" },
    ],
    keys: [
      { hip: [128, 108], torso: -84, legs: [abs([152, 194]), abs([74, 154], -1, 175)], arms: [rel([2, 58]), rel([2, 58])] },
      { hip: [116, 148], torso: -78, legs: [abs([152, 194]), abs([74, 154], -1, 175)], arms: [rel([2, 58]), rel([2, 58])] },
    ],
  },
  "ex-hiperextension-45": {
    duration: 3,
    cue: "Baja flexionando la cadera y sube con el glúteo, sin arquear la espalda al final.",
    props: [
      { kind: "line", from: [58, 178], to: [150, 108], w: 7 },
      { kind: "line", from: [96, 150], to: [96, 200], w: 6 },
      { kind: "pad", at: "hip", off: [8, 8], r: 9 },
      { kind: "pad", at: "ankle", off: [8, -7], r: 6 },
    ],
    keys: [
      { hip: [132, 108], torso: 72, head: 80, legs: [abs([70, 170], -1, -40)], arms: [rel([14, 10], -1)] },
      { hip: [132, 108], torso: -45, head: -35, legs: [abs([70, 170], -1, -40)], arms: [rel([14, 10], -1)] },
    ],
  },
  "ex-curl-femoral": {
    duration: 2.6,
    cue: "Cadera pegada al banco; lleva el rodillo hacia los glúteos y baja lento.",
    props: [
      { kind: "rect", x: 40, y: 150, w: 150, h: 8 },
      { kind: "line", from: [60, 158], to: [60, 200], w: 6 },
      { kind: "line", from: [170, 158], to: [170, 200], w: 6 },
      { kind: "pad", at: "ankle", off: [0, -8], r: 7 },
    ],
    keys: [
      { hip: [122, 143], torso: 180, legs: [abs([210, 146], 1, 90)], arms: [abs([70, 162], 1)] },
      { hip: [122, 143], torso: 180, legs: [abs([150, 104], 1, -10)], arms: [abs([70, 162], 1)] },
    ],
  },

  /* ---------- Cardio ---------- */
  "ex-caminata-inclinada": walk(1.3, 6, [
    { kind: "rect", x: 56, y: 194, w: 160, h: 7, rot: -4 },
    { kind: "line", from: [206, 186], to: [214, 108], w: 5 },
    { kind: "rect", x: 200, y: 98, w: 26, h: 10 },
  ], "Inclinación 8–12 %, pasos completos y sin agarrarte."),
  "ex-caminata-suave": walk(1.6, 0, [], "Ritmo cómodo, pasos naturales."),
  "ex-cardio-largo": walk(1.1, 0, [], "Ritmo sostenible: poder hablar, pero no cantar."),
  "ex-bici-suave": bike(1.6, "Ritmo constante, resistencia baja o media."),
  "ex-bici-intervalos": bike(0.8, "Tramos rápidos y suaves alternados."),
  "ex-eliptica": elliptical(),

  /* ---------- Espalda / bíceps ---------- */
  "ex-remo-barra": {
    duration: 2.6,
    cue: "Torso inclinado y quieto; lleva la barra al abdomen juntando las escápulas.",
    props: [{ kind: "barbell", at: "hand" }],
    keys: [
      { hip: [110, 112], torso: -38, legs: [abs([132, 194])], arms: [rel([0, 58])] },
      { hip: [110, 112], torso: -38, legs: [abs([132, 194])], arms: [rel([-24, 30])] },
    ],
  },
  "ex-remo-mancuerna": {
    duration: 2.6,
    cue: "Rodilla y mano en el banco; tira del codo hacia la cadera sin girar el torso.",
    props: [
      { kind: "rect", x: 62, y: 150, w: 140, h: 9 },
      { kind: "line", from: [80, 159], to: [80, 200], w: 6 },
      { kind: "line", from: [186, 159], to: [186, 200], w: 6 },
      { kind: "dumbbell", at: "hand" },
    ],
    keys: [
      { hip: [96, 118], torso: -4, legs: [abs([92, 194]), abs([72, 146], -1, 180)], arms: [rel([0, 60]), abs([176, 150], 1)] },
      { hip: [96, 118], torso: -4, legs: [abs([92, 194]), abs([72, 146], -1, 180)], arms: [rel([-26, 24]), abs([176, 150], 1)] },
    ],
  },
  "ex-pullover-mancuerna": {
    duration: 3.2,
    cue: "Codos fijos; lleva la mancuerna en arco por detrás de la cabeza y regresa.",
    view: [0, -10, 260, 225],
    props: [
      { kind: "rect", x: 50, y: 150, w: 140, h: 8 },
      { kind: "line", from: [70, 158], to: [70, 200], w: 6 },
      { kind: "line", from: [170, 158], to: [170, 200], w: 6 },
      { kind: "dumbbell", at: "hand" },
    ],
    keys: [
      { hip: [160, 142], torso: 180, legs: [abs([206, 194])], arms: [polar(-85, 58)] },
      { hip: [160, 142], torso: 180, legs: [abs([206, 194])], arms: [polar(172, 58)] },
    ],
  },
  "ex-face-pull-polea": {
    duration: 2.6,
    cue: "Tira hacia la cara con los codos altos y abre los hombros al final.",
    props: [
      { kind: "line", from: [240, 30], to: [240, 200], w: 8 },
      { kind: "cable", from: [236, 52], to: "hand" },
      { kind: "handle", at: "hand" },
    ],
    keys: [
      { hip: [120, 106], torso: -95, legs: [abs([132, 194]), abs([104, 194])], arms: [polar(-3, 60), polar(-3, 60)] },
      { hip: [120, 106], torso: -95, legs: [abs([132, 194]), abs([104, 194])], arms: [rel([16, -12], -1), rel([16, -12], -1)] },
    ],
  },
  "ex-curl-biceps": {
    duration: 2.6,
    cue: "Codos quietos pegados al cuerpo; sube y baja lento, sin balancearte.",
    props: [
      { kind: "dumbbell", at: "hand" },
      { kind: "dumbbell", at: "hand2" },
    ],
    keys: [
      { hip: [130, 104], torso: -90, legs: [abs([130, 194])], arms: [rel([3, 58]), rel([3, 58])] },
      { hip: [130, 104], torso: -90, legs: [abs([130, 194])], arms: [rel([20, 10]), rel([20, 10])] },
    ],
  },
  "ex-remo-t": {
    duration: 2.6,
    cue: "Torso firme e inclinado; tira del agarre hacia el pecho bajo.",
    props: [
      { kind: "line", from: [40, 197], to: "hand", w: 5, color: "weight" },
      { kind: "barbell", at: "hand", off: [-14, 4] },
    ],
    keys: [
      { hip: [112, 114], torso: -36, legs: [abs([136, 194])], arms: [rel([2, 58])] },
      { hip: [112, 114], torso: -36, legs: [abs([136, 194])], arms: [rel([-10, 28])] },
    ],
  },

  /* ---------- Pecho / hombro / tríceps ---------- */
  "ex-press-pecho-mancuernas": {
    duration: 2.6,
    cue: "Escápulas juntas; empuja hacia arriba y baja controlando con los codos a 45–60°.",
    view: [0, 50, 260, 160],
    props: [
      { kind: "rect", x: 46, y: 150, w: 140, h: 8 },
      { kind: "line", from: [70, 158], to: [70, 200], w: 6 },
      { kind: "line", from: [166, 158], to: [166, 200], w: 6 },
      { kind: "dumbbell", at: "hand", off: [0, -4] },
    ],
    keys: [
      { hip: [150, 142], torso: 180, legs: [abs([196, 194])], arms: [rel([12, -10])] },
      { hip: [150, 142], torso: 180, legs: [abs([196, 194])], arms: [rel([0, -61])] },
    ],
  },
  "ex-press-pecho": {
    duration: 2.6,
    cue: "Espalda pegada al respaldo; empuja hasta casi extender y regresa lento.",
    props: [
      { kind: "rect", x: 84, y: 152, w: 50, h: 8 },
      { kind: "rect", x: 88, y: 84, w: 8, h: 68 },
      { kind: "line", from: [106, 160], to: [106, 200], w: 6 },
      { kind: "line", from: [214, 40], to: [214, 200], w: 10 },
      { kind: "line", from: "hand", to: [214, 96], w: 4 },
      { kind: "handle", at: "hand" },
    ],
    keys: [
      { hip: [108, 148], torso: -90, legs: [abs([158, 194])], arms: [rel([22, 6])] },
      { hip: [108, 148], torso: -90, legs: [abs([158, 194])], arms: [rel([60, 6])] },
    ],
  },
  "ex-press-inclinado": {
    duration: 2.6,
    cue: "Banco a unos 30°; empuja sobre la parte alta del pecho.",
    view: [0, 20, 260, 190],
    props: [
      { kind: "line", from: [160, 150], to: [84, 106], w: 9 },
      { kind: "line", from: [140, 152], to: [182, 152], w: 7 },
      { kind: "line", from: [150, 152], to: [150, 200], w: 6 },
      { kind: "dumbbell", at: "hand", off: [0, -4] },
    ],
    keys: [
      { hip: [150, 142], torso: -150, legs: [abs([198, 194])], arms: [rel([16, -8])] },
      { hip: [150, 142], torso: -150, legs: [abs([198, 194])], arms: [rel([-4, -61])] },
    ],
  },
  "ex-press-militar-mancuernas": {
    duration: 2.6,
    hipW: 9,
    shoulderW: 16,
    dims: { thigh: 18, foot: 4 },
    view: [0, 10, 260, 200],
    cue: "Vista de frente: empuja hacia arriba sin arquear la espalda.",
    props: [
      { kind: "rect", x: 100, y: 150, w: 48, h: 8 },
      { kind: "dumbbell", at: "hand" },
      { kind: "dumbbell", at: "hand2" },
    ],
    keys: [
      { hip: [124, 148], torso: -90, legs: [abs([140, 196], -1, 90), abs([108, 196], 1, 90)], arms: [rel([32, -28], 1), rel([-32, -28], -1)] },
      { hip: [124, 148], torso: -90, legs: [abs([140, 196], -1, 90), abs([108, 196], 1, 90)], arms: [rel([8, -60], 1), rel([-8, -60], -1)] },
    ],
  },
  "ex-pajaros-mancuernas": {
    duration: 2.6,
    hipW: 9,
    shoulderW: 15,
    dims: { torso: 42, foot: 4 },
    cue: "Vista de frente, inclinada hacia adelante: abre los brazos hasta la altura de los hombros.",
    props: [
      { kind: "dumbbell", at: "hand" },
      { kind: "dumbbell", at: "hand2" },
    ],
    keys: [
      { hip: [130, 112], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [polar(86, 60, 1), polar(94, 60, -1)] },
      { hip: [130, 112], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [polar(-2, 60, 1), polar(182, 60, -1)] },
    ],
  },
  "ex-extension-triceps": {
    duration: 2.4,
    cue: "Codos fijos a los costados; extiende hacia abajo y regresa hasta 90°.",
    props: [
      { kind: "line", from: [204, 10], to: [204, 200], w: 8 },
      { kind: "cable", from: [198, 20], to: "hand" },
      { kind: "handle", at: "hand" },
    ],
    view: [0, 0, 260, 210],
    keys: [
      { hip: [126, 104], torso: -82, legs: [abs([130, 194])], arms: [rel([24, 20])] },
      { hip: [126, 104], torso: -82, legs: [abs([130, 194])], arms: [rel([6, 61])] },
    ],
  },

  /* ---------- Abdomen ---------- */
  "ex-dead-bug": {
    duration: 5,
    mode: "loop",
    cue: "Espalda baja pegada al suelo; extiende brazo y pierna contrarios, alternando.",
    view: [0, 70, 260, 140],
    keys: [
      { hip: [150, 186], torso: 180, head: 180, legs: [relLeg([44, -46], -1, -60), relLeg([44, -46], -1, -60)], arms: [polar(-90, 60), polar(-90, 60)] },
      { hip: [150, 186], torso: 180, head: 180, legs: [relLeg([88, -8], -1, -20), relLeg([44, -46], -1, -60)], arms: [polar(-90, 60), polar(186, 60)] },
      { hip: [150, 186], torso: 180, head: 180, legs: [relLeg([44, -46], -1, -60), relLeg([44, -46], -1, -60)], arms: [polar(-90, 60), polar(-90, 60)] },
      { hip: [150, 186], torso: 180, head: 180, legs: [relLeg([44, -46], -1, -60), relLeg([88, -8], -1, -20)], arms: [polar(186, 60), polar(-90, 60)] },
    ],
  },
  "ex-plancha-lateral": {
    duration: 3,
    cue: "Codo bajo el hombro; sube la cadera hasta alinear el cuerpo y mantén.",
    view: [0, 90, 260, 120],
    keys: [
      { hip: [116, 190], torso: -156, legs: [abs([204, 196], -1, 0)], arms: [abs([91, 198], 1), fromHip([-6, -8], -1)] },
      { hip: [118, 178], torso: -168, legs: [abs([204, 196], -1, 0)], arms: [abs([91, 198], 1), fromHip([-6, -8], -1)] },
    ],
  },
  "ex-plancha": {
    duration: 3,
    cue: "Cuerpo en línea recta, abdomen y glúteos firmes. Mantén la posición.",
    view: [0, 90, 260, 120],
    keys: [
      { hip: [116, 172], torso: -6, head: -8, legs: [abs([29, 190], 1, 100)], arms: [abs([204, 198], 1)] },
      { hip: [116, 171], torso: -6, head: -8, legs: [abs([29, 190], 1, 100)], arms: [abs([204, 198], 1)] },
    ],
  },
  "ex-crunch-inverso": {
    duration: 2.6,
    cue: "Enrolla la pelvis llevando las rodillas al pecho; baja lento.",
    view: [0, 70, 260, 140],
    keys: [
      { hip: [140, 188], torso: 180, head: 180, legs: [relLeg([46, -44], -1, -40)], arms: [abs([124, 197], -1)] },
      { hip: [142, 178], torso: 170, head: 180, legs: [relLeg([8, -56], -1, -60)], arms: [abs([124, 197], -1)] },
    ],
  },
  "ex-pallof-press": {
    duration: 2.6,
    cue: "La polea está a tu costado: empuja al frente y no dejes que te gire.",
    props: [
      { kind: "line", from: [150, 30], to: [150, 200], w: 6 },
      { kind: "line", from: [150, 84], to: "hand", w: 2 },
      { kind: "handle", at: "hand" },
    ],
    keys: [
      { hip: [130, 108], torso: -90, legs: [abs([146, 194]), abs([114, 194])], arms: [rel([14, 22]), rel([14, 22])] },
      { hip: [130, 108], torso: -90, legs: [abs([146, 194]), abs([114, 194])], arms: [rel([60, 14]), rel([60, 14])] },
    ],
  },
  "ex-elevaciones-piernas": {
    duration: 3,
    cue: "Espalda baja pegada al suelo; sube las piernas y baja sin tocar el piso.",
    view: [0, 70, 260, 140],
    keys: [
      { hip: [140, 188], torso: 180, head: 180, legs: [polarLeg(-4, 88, -10)], arms: [abs([130, 197], -1)] },
      { hip: [140, 188], torso: 180, head: 180, legs: [polarLeg(-80, 88, -80)], arms: [abs([130, 197], -1)] },
    ],
  },
};

export function animationFor(exerciseId: string | undefined): Anim | undefined {
  return exerciseId ? ANIMATIONS[exerciseId] : undefined;
}

/* ------------------------------ Calentamiento ------------------------------ */

const FRONT = { hipW: 9, shoulderW: 15, dims: { foot: 4 } } as const;

function sinFrame(duration: number, cue: string, extra: Partial<Anim>, frame: (f: number) => Pose): Anim {
  return { duration, mode: "loop", cue, ...extra, frame: (t) => frame(2 * Math.PI * t) };
}

/** Cuadrupedia (manos y rodillas en el suelo), mirando a la derecha. */
const quad = (over: Partial<Pose> = {}): Pose => ({
  hip: [100, 150],
  torso: -12,
  head: 0,
  legs: [abs([56, 196], -1, 180), abs([56, 196], -1, 180)],
  arms: [abs([157, 198], 1), abs([157, 198], 1)],
  ...over,
});

const WARMUP: Record<string, Anim> = {
  hipCircles: sinFrame(2.4, "Manos en la cadera: dibuja círculos amplios con la cadera, 10 por lado.", FRONT, (f) => ({
    hip: [130 + 11 * Math.cos(f), 104 + 3 * Math.sin(f)],
    torso: -90 - 7 * Math.cos(f),
    legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)],
    arms: [fromHip([16, -2], -1), fromHip([-16, -2], 1)],
  })),
  legSwing: {
    duration: 2,
    cue: "Apóyate en algo firme y balancea la pierna adelante y atrás, relajada.",
    props: [{ kind: "line", from: [180, 70], to: [180, 200], w: 6 }],
    keys: [
      { hip: [128, 104], torso: -90, legs: [polarLeg(125, 88, 20), abs([128, 194])], arms: [abs([180, 106], 1), rel([2, 58])] },
      { hip: [128, 104], torso: -90, legs: [polarLeg(45, 88, -20), abs([128, 194])], arms: [abs([180, 106], 1), rel([2, 58])] },
    ],
  },
  squatBW: {
    duration: 3.4,
    cue: "Baja profundo con el pecho arriba y quédate 2 s abajo.",
    keys: [
      { hip: [130, 104], torso: -90, legs: [abs([130, 194])], arms: [polar(80, 60)] },
      { hip: [100, 160], torso: -55, legs: [abs([130, 194])], arms: [polar(-5, 60)] },
      { hip: [100, 160], torso: -55, legs: [abs([130, 194])], arms: [polar(-5, 60)] },
    ],
  },
  lateralWalk: {
    duration: 3,
    mode: "loop",
    ...FRONT,
    dims: { thigh: 30, foot: 4 },
    cue: "Media sentadilla y banda tensa: paso lateral sin juntar los pies del todo.",
    props: [{ kind: "line", from: "ankle", to: "ankle2", w: 3, color: "weight" }],
    keys: [
      { hip: [124, 130], torso: -90, legs: [abs([138, 196], -1, 90), abs([110, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
      { hip: [136, 130], torso: -90, legs: [abs([162, 196], -1, 90), abs([110, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
      { hip: [148, 130], torso: -90, legs: [abs([162, 196], -1, 90), abs([134, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
      { hip: [136, 130], torso: -90, legs: [abs([162, 196], -1, 90), abs([110, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
    ],
  },
  hingeBW: {
    duration: 3,
    cue: "Manos en la cadera: llévala atrás con la espalda recta y vuelve apretando glúteo.",
    keys: [
      { hip: [127, 105], torso: -90, legs: [abs([130, 194])], arms: [fromHip([10, -6], 1)] },
      { hip: [104, 112], torso: -14, legs: [abs([130, 194])], arms: [fromHip([10, -6], 1)] },
    ],
  },
  armCircles: sinFrame(2, "Brazos estirados: círculos amplios, 10 adelante y 10 atrás.", {}, (f) => {
    const ang = (f * 180) / Math.PI + 90;
    return { hip: [130, 104], torso: -90, legs: [abs([130, 194])], arms: [polar(ang, 61), polar(ang, 61)] };
  }),
  catCow: {
    duration: 4,
    view: [0, 70, 260, 140],
    cue: "Redondea la espalda mirando al ombligo, luego hunde la espalda mirando al frente.",
    keys: [
      quad({ spine: 14, head: 100 }),
      quad({ spine: -10, head: -35 }),
    ],
  },
  quadRotation: {
    duration: 3.4,
    view: [0, 50, 260, 160],
    cue: "Desde cuadrupedia, abre el brazo hacia el techo siguiéndolo con la mirada.",
    keys: [
      quad({ arms: [abs([150, 196], 1), abs([157, 198], 1)], head: 60 }),
      quad({ arms: [polar(-95, 61), abs([157, 198], 1)], head: -70 }),
    ],
  },
  pullApart: {
    duration: 2.4,
    ...FRONT,
    cue: "Vista de frente: brazos al frente a la altura del pecho; abre la banda juntando los omóplatos.",
    props: [{ kind: "line", from: "hand", to: "hand2", w: 3, color: "weight" }],
    keys: [
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([-4, 14], 1), rel([4, 14], -1)] },
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [polar(-2, 61, 1), polar(182, 61, -1)] },
    ],
  },
  scapRetraction: {
    duration: 2.4,
    cue: "Brazos estirados al frente: junta los omóplatos sin doblar los codos y suelta.",
    keys: [
      { hip: [130, 104], torso: -88, legs: [abs([130, 194])], arms: [polar(0, 61), polar(0, 61)] },
      { hip: [130, 104], torso: -96, head: -92, legs: [abs([130, 194])], arms: [polar(0, 61), polar(0, 61)] },
    ],
  },
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/**
 * Animación para una actividad de calentamiento, según su nombre.
 * "Series ligeras del primer ejercicio" usa la animación de ese ejercicio.
 */
export function warmupAnimationFor(name: string, firstExerciseId?: string): Anim | undefined {
  const n = norm(name);
  if (n.includes("primer ejercicio")) return animationFor(firstExerciseId);
  if (n.includes("caminata lateral")) return WARMUP.lateralWalk;
  if (n.includes("caminadora") || n.includes("caminata") || n.includes("calor")) return ANIMATIONS["ex-caminata-suave"];
  if (n.includes("eliptica")) return ANIMATIONS["ex-eliptica"];
  if (n.includes("bici")) return ANIMATIONS["ex-bici-suave"];
  if (n.includes("circulos de cadera")) return WARMUP.hipCircles;
  if (n.includes("balanceo de pierna")) return WARMUP.legSwing;
  if (n.includes("sentadilla")) return WARMUP.squatBW;
  if (n.includes("puente")) return ANIMATIONS["ex-hip-thrust-o-puente"];
  if (n.includes("bisagra")) return WARMUP.hingeBW;
  if (n.includes("circulos de brazos")) return WARMUP.armCircles;
  if (n.includes("gato")) return WARMUP.catCow;
  if (n.includes("rotacion") && n.includes("cuadrupedia")) return WARMUP.quadRotation;
  if (n.includes("pull apart")) return WARMUP.pullApart;
  if (n.includes("face pull")) return ANIMATIONS["ex-face-pull-polea"];
  if (n.includes("retraccion escapular")) return WARMUP.scapRetraction;
  return undefined;
}

/** Todas las animaciones de calentamiento (para revisión). */
export const WARMUP_ANIMATIONS = WARMUP;

/* ------------------------------ Estiramientos ------------------------------ */
// Estiramientos estáticos: la figura entra en la postura y la mantiene un momento.

/** Ida a la postura, mantener y volver. */
const hold = (entry: Pose, stretch: Pose): Pose[] => [entry, stretch, stretch];

const FLOOR_VIEW: Anim["view"] = [0, 60, 260, 150];

const STRETCH: Record<string, Anim> = {
  figure4: {
    duration: 5,
    view: FLOOR_VIEW,
    cue: "Boca arriba, tobillo sobre la rodilla contraria; acerca las piernas al pecho.",
    keys: hold(
      { hip: [140, 190], torso: 180, head: 180, legs: [abs([166, 152], 1, -60), abs([186, 196], -1, 0)], arms: [abs([140, 197], -1), abs([140, 197], -1)] },
      { hip: [140, 190], torso: 180, head: 180, legs: [abs([138, 141], 1, -60), abs([178, 150], -1, -20)], arms: [abs([156, 150], -1), abs([156, 150], -1)] },
    ),
  },
  glutealCross: {
    duration: 5,
    view: [0, 40, 260, 170],
    cue: "Sentada, cruza la pierna y abraza la rodilla hacia el pecho; espalda larga.",
    keys: hold(
      { hip: [96, 192], torso: -88, legs: [abs([140, 196], -1, 0), abs([184, 196], -1, -80)], arms: [abs([104, 198], 1), abs([90, 198], 1)] },
      { hip: [96, 192], torso: -80, legs: [abs([124, 196], -1, 0), abs([184, 196], -1, -80)], arms: [abs([124, 150], -1), abs([124, 150], -1)] },
    ),
  },
  hamstringBand: {
    duration: 5,
    view: [0, 50, 260, 160],
    cue: "Boca arriba con la banda en el pie: sube la pierna estirada hasta sentir el femoral.",
    props: [{ kind: "line", from: "hand", to: "ankle", w: 2, color: "weight" }],
    keys: hold(
      { hip: [120, 190], torso: 180, head: 180, legs: [polarLeg(-40, 88, -40), abs([208, 196], -1, -80)], arms: [polar(-35, 56), polar(-35, 56)] },
      { hip: [120, 190], torso: 180, head: 180, legs: [polarLeg(-82, 88, -82), abs([208, 196], -1, -80)], arms: [polar(-55, 56), polar(-55, 56)] },
    ),
  },
  quadStanding: {
    duration: 5,
    cue: "De pie, lleva el talón al glúteo con las rodillas juntas; apóyate si lo necesitas.",
    props: [{ kind: "line", from: [196, 30], to: [196, 200], w: 6 }],
    keys: hold(
      { hip: [128, 104], torso: -90, legs: [abs([112, 168], -1, 170), abs([128, 194])], arms: [rel([-2, 60]), abs([196, 100], 1)] },
      { hip: [128, 104], torso: -90, legs: [abs([112, 110], -1, -100), abs([128, 194])], arms: [abs([112, 106], -1), abs([196, 100], 1)] },
    ),
  },
  hipFlexorLunge: {
    duration: 5,
    cue: "Rodilla de atrás en el suelo: lleva la cadera al frente y aprieta el glúteo.",
    keys: hold(
      { hip: [112, 148], torso: -90, legs: [abs([172, 196], -1, 0), abs([64, 196], -1, 180)], arms: [abs([164, 150], 1), polar(90, 60)] },
      { hip: [126, 156], torso: -96, legs: [abs([172, 196], -1, 0), abs([72, 196], -1, 180)], arms: [polar(-82, 61), polar(-82, 61)] },
    ),
  },
  butterfly: {
    duration: 5,
    view: [0, 50, 260, 160],
    cue: "Sentada, plantas juntas: deja caer las rodillas hacia los lados y lleva el pecho al frente.",
    keys: hold(
      { hip: [100, 192], torso: -86, legs: [abs([128, 196], -1, 0), abs([128, 196], -1, 0)], arms: [abs([130, 194], 1), abs([130, 194], 1)] },
      { hip: [100, 192], torso: -62, head: -50, legs: [abs([140, 196], -1, 0), abs([140, 196], -1, 0)], arms: [abs([142, 194], 1), abs([142, 194], 1)] },
    ),
  },
  calfWall: {
    duration: 5,
    cue: "Manos en la pared, pierna de atrás estirada y talón en el suelo; inclínate al frente.",
    props: [{ kind: "line", from: [206, 20], to: [206, 200], w: 8 }],
    keys: hold(
      { hip: [124, 108], torso: -78, legs: [abs([162, 194]), abs([84, 194], -1, 0)], arms: [abs([202, 74], 1), abs([202, 74], 1)] },
      { hip: [138, 114], torso: -68, legs: [abs([166, 194]), abs([82, 194], -1, 0)], arms: [abs([202, 74], 1), abs([202, 74], 1)] },
    ),
  },
  childPose: {
    duration: 5,
    view: [0, 70, 260, 140],
    cue: "De rodillas, siéntate sobre los talones y estira los brazos al frente.",
    keys: hold(
      quad(),
      { hip: [76, 160], torso: 32, head: 15, legs: [abs([66, 196], -1, 180), abs([66, 196], -1, 180)], arms: [abs([198, 196], 1), abs([198, 196], 1)] },
    ),
  },
  chestDoor: {
    duration: 5,
    cue: "Antebrazo en el marco a la altura del hombro; da un paso al frente.",
    props: [{ kind: "line", from: [94, 4], to: [94, 200], w: 8 }],
    view: [0, -5, 260, 215],
    keys: hold(
      { hip: [126, 104], torso: -90, legs: [abs([134, 194]), abs([120, 194])], arms: [abs([98, 18], 1), rel([2, 58])] },
      { hip: [140, 104], torso: -88, legs: [abs([160, 194]), abs([122, 194])], arms: [abs([98, 18], 1), rel([2, 58])] },
    ),
  },
  crossArm: {
    duration: 5,
    ...FRONT,
    cue: "Vista de frente: cruza el brazo estirado y empújalo hacia el pecho con la otra mano.",
    keys: hold(
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([-58, 8], 1), rel([34, 18], -1)] },
    ),
  },
  tricepsOverhead: {
    duration: 5,
    ...FRONT,
    view: [0, -10, 260, 215],
    cue: "Vista de frente: codo arriba, mano detrás de la cabeza; empuja el codo suave.",
    keys: hold(
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([-16, -14], -1), rel([36, -34], 1)] },
    ),
  },
  neckSide: {
    duration: 5,
    ...FRONT,
    cue: "Vista de frente: inclina la oreja hacia el hombro, hombros abajo.",
    keys: hold(
      { hip: [130, 104], torso: -90, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
      { hip: [130, 104], torso: -90, head: -55, legs: [abs([142, 196], -1, 90), abs([118, 196], 1, 90)], arms: [rel([8, 60], -1), rel([-8, 60], 1)] },
    ),
  },
  cobra: {
    duration: 5,
    view: FLOOR_VIEW,
    cue: "Boca abajo, manos bajo los hombros: eleva el pecho suave, cadera en el suelo.",
    keys: hold(
      { hip: [116, 192], torso: -2, head: -10, legs: [abs([28, 194], 1, 175), abs([28, 194], 1, 175)], arms: [abs([166, 198], 1), abs([166, 198], 1)] },
      { hip: [116, 192], torso: -30, head: -40, legs: [abs([28, 194], 1, 175), abs([28, 194], 1, 175)], arms: [abs([164, 198], 1), abs([164, 198], 1)] },
    ),
  },
  seatedPike: {
    duration: 5,
    view: FLOOR_VIEW,
    cue: "Sentada con piernas estiradas: inclínate desde la cadera hacia los pies.",
    keys: hold(
      { hip: [86, 192], torso: -82, legs: [abs([174, 196], -1, -80), abs([174, 196], -1, -80)], arms: [abs([126, 186], 1), abs([126, 186], 1)] },
      { hip: [86, 192], torso: -28, head: -15, legs: [abs([174, 196], -1, -80), abs([174, 196], -1, -80)], arms: [abs([170, 184], 1), abs([170, 184], 1)] },
    ),
  },
  pigeon: {
    duration: 5,
    view: [0, 50, 260, 160],
    cue: "Pierna de adelante doblada, la de atrás estirada; baja el torso hacia el suelo.",
    keys: hold(
      { hip: [124, 178], torso: -75, legs: [abs([122, 196], -1, 180), abs([36, 196], -1, 175)], arms: [abs([162, 196], 1), abs([162, 196], 1)] },
      { hip: [124, 180], torso: -12, head: -5, legs: [abs([122, 196], -1, 180), abs([36, 196], -1, 175)], arms: [abs([214, 196], 1), abs([214, 196], 1)] },
    ),
  },
  straddle: {
    duration: 5,
    ...FRONT,
    view: [0, 60, 260, 150],
    cue: "Vista de frente: piernas abiertas y estiradas; lleva las manos al frente, espalda larga.",
    keys: hold(
      { hip: [130, 190], torso: -90, legs: [abs([226, 196], 1, -90), abs([34, 196], -1, -90)], arms: [abs([176, 194], 1), abs([84, 194], -1)] },
      { hip: [130, 190], torso: -90, legs: [abs([226, 196], 1, -90), abs([34, 196], -1, -90)], arms: [abs([196, 196], 1), abs([64, 196], -1)] },
    ),
  },
};

/** Animación para un estiramiento, según su nombre. */
export function stretchAnimationFor(name: string): Anim | undefined {
  const n = norm(name);
  if (n.includes("figura 4")) return STRETCH.figure4;
  if (n.includes("gluteo cruzado")) return STRETCH.glutealCross;
  if (n.includes("femoral")) return STRETCH.hamstringBand;
  if (n.includes("cuadriceps")) return STRETCH.quadStanding;
  if (n.includes("flexor de cadera") || n.includes("zancada")) return STRETCH.hipFlexorLunge;
  if (n.includes("mariposa")) return STRETCH.butterfly;
  if (n.includes("pantorrilla")) return STRETCH.calfWall;
  if (n.includes("postura del nino")) return STRETCH.childPose;
  if (n.includes("pecho en")) return STRETCH.chestDoor;
  if (n.includes("brazo cruzado")) return STRETCH.crossArm;
  if (n.includes("triceps")) return STRETCH.tricepsOverhead;
  if (n.includes("cuello")) return STRETCH.neckSide;
  if (n.includes("cobra")) return STRETCH.cobra;
  if (n.includes("pinza")) return STRETCH.seatedPike;
  if (n.includes("paloma")) return STRETCH.pigeon;
  if (n.includes("straddle") || n.includes("piernas abiertas")) return STRETCH.straddle;
  if (n.includes("sentadilla")) return WARMUP.squatBW;
  if (n.includes("gato")) return WARMUP.catCow;
  return undefined;
}

export const STRETCH_ANIMATIONS = STRETCH;
