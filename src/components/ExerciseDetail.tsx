"use client";

import { PlayCircle } from "lucide-react";
import { useState } from "react";
import type { ExerciseInfo } from "@/lib/types";
import { Demo } from "./Demo";
import { Button, Modal } from "./ui";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <h3 className="mb-1 text-sm font-bold uppercase tracking-wide text-lime-400">{title}</h3>
      <div className="text-sm leading-relaxed text-zinc-200">{children}</div>
    </div>
  );
}

function List({ items, ordered }: { items: string[]; ordered?: boolean }) {
  if (!items.length) return <p className="text-zinc-500">Sin información registrada.</p>;
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={ordered ? "list-decimal space-y-1 pl-5" : "list-disc space-y-1 pl-5"}>
      {items.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </Tag>
  );
}

function Text({ value }: { value: string }) {
  return value.trim() ? <p className="whitespace-pre-line">{value}</p> : <p className="text-zinc-500">Sin información registrada.</p>;
}

export function ExerciseDetailContent({ info }: { info: ExerciseInfo }) {
  return (
    <div>
      <Demo url={info.demoUrl} searchQuery={info.name} exerciseId={info.id} />
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {info.muscleGroup && <span className="rounded-full bg-zinc-800 px-3 py-1">{info.muscleGroup}</span>}
        {info.equipment && <span className="rounded-full bg-zinc-800 px-3 py-1">{info.equipment}</span>}
      </div>
      <Section title="Músculos principales"><List items={info.primaryMuscles} /></Section>
      <Section title="Músculos secundarios"><List items={info.secondaryMuscles} /></Section>
      <Section title="Posición inicial"><Text value={info.startPosition} /></Section>
      <Section title="Ejecución paso a paso"><List items={info.steps} ordered /></Section>
      <Section title="Técnica correcta"><Text value={info.technique} /></Section>
      <Section title="Respiración"><Text value={info.breathing} /></Section>
      <Section title="Errores comunes"><List items={info.commonMistakes} /></Section>
      <Section title="Consejos de seguridad"><List items={info.safetyTips} /></Section>
    </div>
  );
}

/** Botón "VER CÓMO SE HACE" + modal con la ficha técnica. */
export function HowToButton({ info, className }: { info: ExerciseInfo | undefined; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!info) return null;
  return (
    <>
      <Button variant="secondary" className={className} onClick={() => setOpen(true)}>
        <PlayCircle size={20} /> VER CÓMO SE HACE
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={info.name}>
        <ExerciseDetailContent info={info} />
      </Modal>
    </>
  );
}
