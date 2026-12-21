"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { demoKind } from "@/components/Demo";
import { animationFor } from "@/data/animations";
import { HowToButton } from "@/components/ExerciseDetail";
import { Button, Card, Empty, Field, inputCls, Loading, Modal, PageHeader } from "@/components/ui";
import { deleteExerciseInfo, exerciseInUse, newExerciseInfo, saveExerciseInfo } from "@/lib/routines";
import { useAppState } from "@/lib/store";
import type { ExerciseInfo } from "@/lib/types";
import { linesToList } from "@/lib/utils";

function InfoForm({ initial, onDone }: { initial: ExerciseInfo; onDone: () => void }) {
  const [f, setF] = useState(() => ({
    ...initial,
    primary: initial.primaryMuscles.join("\n"),
    secondary: initial.secondaryMuscles.join("\n"),
    stepsText: initial.steps.join("\n"),
    mistakes: initial.commonMistakes.join("\n"),
    safety: initial.safetyTips.join("\n"),
  }));
  const set = (patch: Partial<typeof f>) => setF((p) => ({ ...p, ...patch }));
  const kind = demoKind(f.demoUrl);

  const save = () => {
    if (!f.name.trim()) return alert("El ejercicio necesita un nombre.");
    saveExerciseInfo({
      id: f.id,
      name: f.name.trim(),
      muscleGroup: f.muscleGroup.trim(),
      equipment: f.equipment.trim(),
      primaryMuscles: linesToList(f.primary),
      secondaryMuscles: linesToList(f.secondary),
      startPosition: f.startPosition,
      steps: linesToList(f.stepsText),
      technique: f.technique,
      breathing: f.breathing,
      commonMistakes: linesToList(f.mistakes),
      safetyTips: linesToList(f.safety),
      demoUrl: f.demoUrl.trim(),
    });
    onDone();
  };

  const ta = (label: string, key: keyof typeof f, hint?: string) => (
    <Field label={label} hint={hint}>
      <textarea className={inputCls} rows={3} value={f[key] as string} onChange={(e) => set({ [key]: e.target.value } as Partial<typeof f>)} />
    </Field>
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Nombre">
        <input className={inputCls} value={f.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Grupo muscular">
          <input className={inputCls} value={f.muscleGroup} onChange={(e) => set({ muscleGroup: e.target.value })} />
        </Field>
        <Field label="Máquina / implemento">
          <input className={inputCls} value={f.equipment} onChange={(e) => set({ equipment: e.target.value })} />
        </Field>
      </div>
      <Field
        label="Demostración (GIF, video .mp4/.webm o YouTube)"
        hint={
          kind === "none"
            ? animationFor(f.id)
              ? "Vacío: se mostrará la animación esquemática."
              : "Vacío: se mostrará «Demostración visual pendiente»."
            : kind === "link"
              ? "No se reconoce como GIF/video: se mostrará como enlace."
              : `Detectado: ${kind === "image" ? "GIF/imagen animada" : kind === "video" ? "video" : "YouTube"}`
        }
      >
        <input className={inputCls} value={f.demoUrl} placeholder="https://..." onChange={(e) => set({ demoUrl: e.target.value })} />
      </Field>
      {ta("Músculos principales", "primary", "Uno por línea")}
      {ta("Músculos secundarios", "secondary", "Uno por línea")}
      {ta("Posición inicial", "startPosition")}
      {ta("Ejecución paso a paso", "stepsText", "Un paso por línea")}
      {ta("Técnica correcta", "technique")}
      {ta("Respiración", "breathing")}
      {ta("Errores comunes", "mistakes", "Uno por línea")}
      {ta("Consejos de seguridad", "safety", "Uno por línea")}
      <Button variant="primary" size="lg" onClick={save}>
        Guardar ficha
      </Button>
    </div>
  );
}

export default function LibraryPage() {
  const s = useAppState();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<ExerciseInfo | null>(null);
  if (!s) return <Loading />;

  const list = [...s.library]
    .filter((l) => `${l.name} ${l.muscleGroup} ${l.equipment}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Biblioteca de ejercicios" subtitle="Fichas técnicas reutilizables en todas tus rutinas" />
      <Button variant="primary" size="lg" onClick={() => setEditing(newExerciseInfo())}>
        <Plus /> Nuevo ejercicio
      </Button>
      <input className={inputCls} placeholder="Buscar ejercicio…" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 && <Empty>No hay ejercicios en la biblioteca.</Empty>}
      {list.map((l) => {
        const used = exerciseInUse(s, l.id);
        return (
          <Card key={l.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-bold">{l.name}</h2>
                <p className="text-sm text-zinc-400">{[l.muscleGroup, l.equipment].filter(Boolean).join(" · ") || "—"}</p>
                <p className="mt-1 text-xs text-zinc-500">{l.demoUrl ? "Con video propio" : animationFor(l.id) ? "Con animación esquemática" : "Demostración visual pendiente"}</p>
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label="Editar" className="rounded-lg bg-zinc-800 p-2" onClick={() => setEditing(l)}>
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Eliminar"
                  className="rounded-lg bg-red-600/80 p-2 disabled:opacity-30"
                  disabled={used}
                  title={used ? "Se usa en una rutina" : "Eliminar"}
                  onClick={() => confirm(`¿Eliminar "${l.name}" de la biblioteca?`) && deleteExerciseInfo(l.id)}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <HowToButton info={l} className="mt-3 w-full" />
          </Card>
        );
      })}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.name ? `Editar: ${editing.name}` : "Nuevo ejercicio"}>
        {editing && <InfoForm key={editing.id} initial={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
