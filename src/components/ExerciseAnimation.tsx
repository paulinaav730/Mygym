"use client";

import { useEffect, useState } from "react";
import { anchorPoint, poseAt, solve, type Anim, type P, type Prop, type Skeleton } from "@/lib/figure";

const NEAR = "#e4e4e7";
const FAR = "#71717a";
const WEIGHT = "#7ea3d1";
const MACHINE = "#52525b";

function pt(sk: Skeleton, p: P | string): P {
  return typeof p === "string" ? anchorPoint(sk, p as Parameters<typeof anchorPoint>[1]) : p;
}

function PropShape({ p, sk }: { p: Prop; sk: Skeleton }) {
  switch (p.kind) {
    case "rect":
      return (
        <rect
          x={p.x}
          y={p.y}
          width={p.w}
          height={p.h}
          rx={3}
          fill={MACHINE}
          transform={p.rot ? `rotate(${p.rot} ${p.x} ${p.y})` : undefined}
        />
      );
    case "line": {
      const a = pt(sk, p.from);
      const b = pt(sk, p.to);
      return (
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={p.color === "weight" ? WEIGHT : MACHINE} strokeWidth={p.w ?? 5} strokeLinecap="round" />
      );
    }
    case "cable": {
      const b = anchorPoint(sk, p.to);
      return (
        <g>
          <line x1={p.from[0]} y1={p.from[1]} x2={b[0]} y2={b[1]} stroke="#a1a1aa" strokeWidth={1.5} />
          <circle cx={p.from[0]} cy={p.from[1]} r={5} fill={MACHINE} />
        </g>
      );
    }
    case "circle":
      return <circle cx={p.c[0]} cy={p.c[1]} r={p.r} fill={p.fill ? MACHINE : "none"} stroke={MACHINE} strokeWidth={3} />;
    case "barbell": {
      const [x, y] = anchorPoint(sk, p.at);
      const o = p.off ?? [0, 0];
      return <circle cx={x + o[0]} cy={y + o[1]} r={13} fill="#18181b" stroke={WEIGHT} strokeWidth={4} />;
    }
    case "dumbbell": {
      const [x, y] = anchorPoint(sk, p.at);
      const o = p.off ?? [0, 0];
      return <rect x={x + o[0] - 8} y={y + o[1] - 5} width={16} height={10} rx={3} fill={WEIGHT} />;
    }
    case "handle": {
      const [x, y] = anchorPoint(sk, p.at);
      const o = p.off ?? [0, 0];
      return <circle cx={x + o[0]} cy={y + o[1]} r={4} fill={MACHINE} stroke="#a1a1aa" strokeWidth={1.5} />;
    }
    case "pad": {
      const [x, y] = anchorPoint(sk, p.at);
      const o = p.off ?? [0, 0];
      return <circle cx={x + o[0]} cy={y + o[1]} r={p.r ?? 7} fill={MACHINE} />;
    }
    case "plate": {
      const [x, y] = anchorPoint(sk, p.at);
      const len = p.len ?? 22;
      const d: P = [Math.round(Math.cos((p.angle * Math.PI) / 180) * 1000) / 1000, Math.round(Math.sin((p.angle * Math.PI) / 180) * 1000) / 1000];
      return (
        <line
          x1={x - d[0] * len}
          y1={y - d[1] * len}
          x2={x + d[0] * len}
          y2={y + d[1] * len}
          stroke={WEIGHT}
          strokeWidth={6}
          strokeLinecap="round"
        />
      );
    }
  }
}

/** Punto de control de la curva de la espalda. */
function spineCtrl(sk: Skeleton): P {
  const dx = sk.shoulder[0] - sk.hip[0];
  const dy = sk.shoulder[1] - sk.hip[1];
  const len = Math.hypot(dx, dy) || 1;
  const k = (2 * sk.spine) / len;
  return [Math.round(((sk.hip[0] + sk.shoulder[0]) / 2 + dy * k) * 100) / 100, Math.round(((sk.hip[1] + sk.shoulder[1]) / 2 - dx * k) * 100) / 100];
}

function Figure({ sk, anim }: { sk: Skeleton; anim: Anim }) {
  const legs = sk.legs;
  const arms = sk.arms;
  const limb = (pts: P[], color: string, w: number, key: string) => (
    <polyline
      key={key}
      points={pts.map((p) => p.join(",")).join(" ")}
      fill="none"
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  const headR = anim.dims?.head ?? 10;
  return (
    <g>
      {/* Miembros lejanos */}
      {legs[1] && limb([legs[1].root, legs[1].knee, legs[1].ankle, legs[1].foot], FAR, 7, "l2")}
      {arms[1] && limb([arms[1].root, arms[1].elbow, arms[1].hand], FAR, 6, "a2")}
      {/* Torso y cabeza */}
      {sk.spine ? (
        <path
          d={`M${sk.hip.join(",")} Q${spineCtrl(sk).join(",")} ${sk.shoulder.join(",")}`}
          fill="none"
          stroke={NEAR}
          strokeWidth={10}
          strokeLinecap="round"
        />
      ) : (
        limb([sk.hip, sk.shoulder], NEAR, 10, "t")
      )}
      <circle cx={sk.headC[0]} cy={sk.headC[1]} r={headR} fill={NEAR} />
      {/* Miembros cercanos */}
      {limb([legs[0].root, legs[0].knee, legs[0].ankle, legs[0].foot], NEAR, 7, "l1")}
      {limb([arms[0].root, arms[0].elbow, arms[0].hand], NEAR, 6, "a1")}
    </g>
  );
}

/** Animación esquemática de un ejercicio. `staticT` congela un instante (para revisión). */
export function ExerciseAnimation({ anim, className, staticT }: { anim: Anim; className?: string; staticT?: number }) {
  const [t, setT] = useState(staticT ?? 0);

  useEffect(() => {
    if (staticT !== undefined) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const loop = (now: number) => {
      // ~30 fps es suficiente y ahorra batería.
      if (now - last > 33) {
        last = now;
        setT(((Math.max(0, now - start) / 1000) % anim.duration) / anim.duration);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [anim, staticT]);

  const sk = solve(poseAt(anim, staticT ?? t), anim);
  const [vx, vy, vw, vh] = anim.view ?? [0, 0, 260, 215];
  const ground = anim.ground === undefined ? 200 : anim.ground;
  const props = anim.props ?? [];
  const behind = props.filter((p) => p.kind === "rect" || p.kind === "line" || p.kind === "circle");
  const front = props.filter((p) => !(p.kind === "rect" || p.kind === "line" || p.kind === "circle"));

  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} className={className} role="img" aria-label="Animación esquemática del ejercicio">
      {ground !== null && <line x1={vx} y1={ground} x2={vx + vw} y2={ground} stroke="#3f3f46" strokeWidth={3} />}
      {behind.map((p, i) => (
        <PropShape key={`b${i}`} p={p} sk={sk} />
      ))}
      <Figure sk={sk} anim={anim} />
      {front.map((p, i) => (
        <PropShape key={`f${i}`} p={p} sk={sk} />
      ))}
    </svg>
  );
}
