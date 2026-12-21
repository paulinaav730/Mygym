/**
 * Motor de animaciones esquemáticas: figura 2D con articulaciones de longitud fija.
 * Las extremidades se resuelven con cinemática inversa de dos segmentos, así los pies
 * y las manos pueden quedar fijos (en el suelo, en la barra) sin que nada se estire.
 * Ángulos en grados, coordenadas SVG (y hacia abajo): 0 = derecha, 90 = abajo, -90 = arriba.
 */

export type P = [number, number];

/** Destino de una mano o un pie. */
export type Target =
  | { abs: P }
  /** Relativo a la raíz del miembro (cadera o hombro) o a la cadera. */
  | { rel: P; from?: "hip" }
  /** Polar relativo a la raíz: [ángulo, distancia]. */
  | { polar: [number, number] };

export interface Limb {
  to: Target;
  /** Lado hacia el que dobla la articulación media (rodilla/codo): 1 o -1. */
  bend: 1 | -1;
  /** Dirección del pie (solo piernas). */
  foot?: number;
}

export interface Pose {
  hip: P;
  torso: number;
  /** Dirección de la cabeza; por defecto la del torso. */
  head?: number;
  /** Curvatura de la espalda: positivo = redondeada (hacia arriba si mira a la derecha). */
  spine?: number;
  legs: [Limb] | [Limb, Limb];
  arms: [Limb] | [Limb, Limb];
}

export type Anchor = "hand" | "hand2" | "hip" | "shoulder" | "knee" | "knee2" | "ankle" | "ankle2" | "elbow" | "elbow2";

export type Prop =
  | { kind: "barbell"; at: Anchor; off?: P }
  | { kind: "dumbbell"; at: Anchor; off?: P }
  | { kind: "handle"; at: Anchor; off?: P }
  | { kind: "pad"; at: Anchor; off?: P; r?: number }
  | { kind: "rect"; x: number; y: number; w: number; h: number; rot?: number }
  | { kind: "line"; from: P | Anchor; to: P | Anchor; w?: number; color?: "machine" | "weight" }
  | { kind: "cable"; from: P; to: Anchor }
  | { kind: "circle"; c: P; r: number; fill?: boolean }
  | { kind: "plate"; at: Anchor; angle: number; len?: number };

export interface Dims {
  torso: number;
  thigh: number;
  shin: number;
  upperArm: number;
  forearm: number;
  head: number;
  foot: number;
}

export const DEFAULT_DIMS: Dims = { torso: 58, thigh: 46, shin: 44, upperArm: 32, forearm: 30, head: 10, foot: 13 };

export interface Anim {
  /** viewBox [x, y, ancho, alto]. */
  view?: [number, number, number, number];
  dims?: Partial<Dims>;
  /** Vista frontal: separación de caderas y hombros desde el centro. */
  hipW?: number;
  shoulderW?: number;
  /** Duración de un ciclo completo en segundos. */
  duration: number;
  /** pingpong: ida y vuelta entre las poses; loop: recorre las poses en círculo. */
  mode?: "pingpong" | "loop";
  keys?: Pose[];
  frame?: (t: number) => Pose;
  props?: Prop[];
  /** Altura del suelo (null = sin suelo). */
  ground?: number | null;
  /** Frase corta con la clave del movimiento. */
  cue?: string;
}

/* ------------------------------ Geometría ------------------------------ */

const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (deg: number): P => [Math.cos(rad(deg)), Math.sin(rad(deg))];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

function lerpAngle(a: number, b: number, t: number) {
  let d = ((b - a + 540) % 360) - 180;
  if (d < -180) d += 360;
  return a + d * t;
}

/** Cinemática inversa de dos segmentos. Devuelve [articulación media, extremo]. */
export function ik(root: P, target: P, l1: number, l2: number, bend: 1 | -1): [P, P] {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const raw = Math.hypot(dx, dy);
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const a = Math.acos(Math.min(1, Math.max(-1, cos)));
  const joint: P = [root[0] + l1 * Math.cos(base + bend * a), root[1] + l1 * Math.sin(base + bend * a)];
  const end: P = [root[0] + d * Math.cos(base), root[1] + d * Math.sin(base)];
  return [joint, end];
}

/* ------------------------------ Resolución ------------------------------ */

export interface Skeleton {
  hip: P;
  shoulder: P;
  headC: P;
  spine: number;
  legs: { root: P; knee: P; ankle: P; foot: P }[];
  arms: { root: P; elbow: P; hand: P }[];
}

function resolveTarget(t: Target, root: P, hip: P): P {
  if ("abs" in t) return t.abs;
  if ("rel" in t) return add(t.from === "hip" ? hip : root, t.rel);
  return add(root, mul(dir(t.polar[0]), t.polar[1]));
}

export function solve(pose: Pose, anim: Anim): Skeleton {
  const D = { ...DEFAULT_DIMS, ...anim.dims };
  const hw = anim.hipW ?? 0;
  const sw = anim.shoulderW ?? 0;
  const shoulder = add(pose.hip, mul(dir(pose.torso), D.torso));
  const headC = add(shoulder, mul(dir(pose.head ?? pose.torso), D.head + 6));
  const legs = pose.legs.map((l, i) => {
    const root: P = add(pose.hip, [i === 0 ? hw : -hw, 0]);
    const [knee, ankle] = ik(root, resolveTarget(l.to, root, pose.hip), D.thigh, D.shin, l.bend);
    return { root, knee, ankle, foot: add(ankle, mul(dir(l.foot ?? 0), D.foot)) };
  });
  const arms = pose.arms.map((l, i) => {
    const root: P = add(shoulder, [i === 0 ? sw : -sw, 0]);
    const [elbow, hand] = ik(root, resolveTarget(l.to, root, pose.hip), D.upperArm, D.forearm, l.bend);
    return { root, elbow, hand };
  });
  // Redondeo: servidor y navegador deben producir exactamente las mismas coordenadas (hidratación).
  const q = (p: P): P => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  return {
    hip: q(pose.hip),
    shoulder: q(shoulder),
    headC: q(headC),
    spine: Math.round((pose.spine ?? 0) * 100) / 100,
    legs: legs.map((l) => ({ root: q(l.root), knee: q(l.knee), ankle: q(l.ankle), foot: q(l.foot) })),
    arms: arms.map((l) => ({ root: q(l.root), elbow: q(l.elbow), hand: q(l.hand) })),
  };
}

/* ------------------------------ Interpolación ------------------------------ */

function lerpTarget(a: Target, b: Target, t: number, rootA: P, rootB: P, hipA: P, hipB: P): Target {
  if ("polar" in a && "polar" in b) {
    return { polar: [lerpAngle(a.polar[0], b.polar[0], t), lerp(a.polar[1], b.polar[1], t)] };
  }
  if ("rel" in a && "rel" in b && a.from === b.from) return { rel: lerpP(a.rel, b.rel, t), from: a.from };
  if ("abs" in a && "abs" in b) return { abs: lerpP(a.abs, b.abs, t) };
  return { abs: lerpP(resolveTarget(a, rootA, hipA), resolveTarget(b, rootB, hipB), t) };
}

function lerpLimbs(a: Limb[], b: Limb[], t: number, rootsA: P[], rootsB: P[], hipA: P, hipB: P): Limb[] {
  return a.map((la, i) => {
    const lb = b[i] ?? la;
    return {
      to: lerpTarget(la.to, lb.to, t, rootsA[i], rootsB[i], hipA, hipB),
      bend: t < 0.5 ? la.bend : lb.bend,
      foot: la.foot !== undefined || lb.foot !== undefined ? lerpAngle(la.foot ?? 0, lb.foot ?? 0, t) : undefined,
    };
  });
}

export function lerpPose(a: Pose, b: Pose, t: number, anim: Anim): Pose {
  const sa = solve(a, anim);
  const sb = solve(b, anim);
  return {
    hip: lerpP(a.hip, b.hip, t),
    torso: lerpAngle(a.torso, b.torso, t),
    spine: a.spine !== undefined || b.spine !== undefined ? lerp(a.spine ?? 0, b.spine ?? 0, t) : undefined,
    head: a.head !== undefined || b.head !== undefined ? lerpAngle(a.head ?? a.torso, b.head ?? b.torso, t) : undefined,
    legs: lerpLimbs(a.legs, b.legs, t, sa.legs.map((l) => l.root), sb.legs.map((l) => l.root), a.hip, b.hip) as Pose["legs"],
    arms: lerpLimbs(a.arms, b.arms, t, sa.arms.map((l) => l.root), sb.arms.map((l) => l.root), a.hip, b.hip) as Pose["arms"],
  };
}

const ease = (x: number) => x * x * (3 - 2 * x);

/** Pose de la animación en la fase t (0..1). */
export function poseAt(anim: Anim, phase: number): Pose {
  // Fase siempre en [0, 1), aunque llegue negativa o mayor que 1.
  const t = Number.isFinite(phase) ? ((phase % 1) + 1) % 1 : 0;
  if (anim.frame) return anim.frame(t);
  const keys = anim.keys ?? [];
  if (keys.length === 1) return keys[0];
  if (anim.mode === "loop") {
    const n = keys.length;
    const x = t * n;
    const i = Math.floor(x) % n;
    return lerpPose(keys[i], keys[(i + 1) % n], ease(x - Math.floor(x)), anim);
  }
  // Ida y vuelta con pequeñas pausas en los extremos.
  const n = keys.length - 1;
  const u = t < 0.5 ? t * 2 : 2 - t * 2;
  const held = Math.min(1, Math.max(0, (u - 0.08) / 0.84));
  const x = held * n;
  const i = Math.min(n - 1, Math.floor(x));
  return lerpPose(keys[i], keys[i + 1], ease(x - i), anim);
}

export function anchorPoint(sk: Skeleton, a: Anchor): P {
  switch (a) {
    case "hand":
      return sk.arms[0].hand;
    case "hand2":
      return (sk.arms[1] ?? sk.arms[0]).hand;
    case "elbow":
      return sk.arms[0].elbow;
    case "elbow2":
      return (sk.arms[1] ?? sk.arms[0]).elbow;
    case "hip":
      return sk.hip;
    case "shoulder":
      return sk.shoulder;
    case "knee":
      return sk.legs[0].knee;
    case "knee2":
      return (sk.legs[1] ?? sk.legs[0]).knee;
    case "ankle":
      return sk.legs[0].ankle;
    case "ankle2":
      return (sk.legs[1] ?? sk.legs[0]).ankle;
  }
}
