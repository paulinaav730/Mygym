"use client";

import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, Field, inputCls, Loading, Modal, PageHeader } from "@/components/ui";
import { newExerciseInfo, newRoutine, saveExerciseInfo, saveRoutine } from "@/lib/routines";
import { getState, useAppState } from "@/lib/store";
import type { CircuitConfig, ExerciseInfo, Routine, RoutineExercise, StretchItem, WarmupItem, Weekday } from "@/lib/types";
import { cx, deepClone, uid, WEEK_ORDER, WEEKDAYS_SHORT } from "@/lib/utils";

function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

function intOr(v: string, fallback: number) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function RowTools({ onUp, onDown, onDelete }: { onUp: () => void; onDown: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-1">
      <button type="button" aria-label="Subir" className="rounded-lg bg-zinc-800 p-2" onClick={onUp}>
        <ArrowUp size={18} />
      </button>
      <button type="button" aria-label="Bajar" className="rounded-lg bg-zinc-800 p-2" onClick={onDown}>
        <ArrowDown size={18} />
      </button>
      <button type="button" aria-label="Eliminar" className="rounded-lg bg-red-600/80 p-2" onClick={onDelete}>
        <Trash2 size={18} />
      </button>
    </div>
  );
}

/* ------------------------------ Etapas 1 y 3 ------------------------------ */

function WarmupEditor({ items, onChange }: { items: WarmupItem[]; onChange: (v: WarmupItem[]) => void }) {
  const set = (i: number, patch: Partial<WarmupItem>) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="flex flex-col gap-3">
      {items.map((w, i) => (
        <div key={w.id} className="rounded-xl border border-zinc-800 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-zinc-400">#{i + 1}</span>
            <RowTools
              onUp={() => onChange(move(items, i, -1))}
              onDown={() => onChange(move(items, i, 1))}
              onDelete={() => onChange(items.filter((_, k) => k !== i))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Field label="Actividad">
              <input className={inputCls} value={w.name} onChange={(e) => set(i, { name: e.target.value })} />
            </Field>
            <Field label="Instrucciones">
              <textarea className={inputCls} rows={2} value={w.instructions} onChange={(e) => set(i, { instructions: e.target.value })} />
            </Field>
            <Field label="Duración (segundos)">
              <input className={inputCls} inputMode="numeric" value={w.durationSec} onChange={(e) => set(i, { durationSec: intOr(e.target.value, 0) })} />
            </Field>
          </div>
        </div>
      ))}
      <Button onClick={() => onChange([...items, { id: uid(), name: "", instructions: "", durationSec: 60 }])}>
        <Plus size={18} /> Agregar actividad de calentamiento
      </Button>
    </div>
  );
}

function StretchEditor({ items, onChange }: { items: StretchItem[]; onChange: (v: StretchItem[]) => void }) {
  const set = (i: number, patch: Partial<StretchItem>) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="flex flex-col gap-3">
      {items.map((w, i) => (
        <div key={w.id} className="rounded-xl border border-zinc-800 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-zinc-400">#{i + 1}</span>
            <RowTools
              onUp={() => onChange(move(items, i, -1))}
              onDown={() => onChange(move(items, i, 1))}
              onDelete={() => onChange(items.filter((_, k) => k !== i))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Field label="Estiramiento">
              <input className={inputCls} value={w.name} onChange={(e) => set(i, { name: e.target.value })} />
            </Field>
            <Field label="Músculo trabajado">
              <input className={inputCls} value={w.muscle} onChange={(e) => set(i, { muscle: e.target.value })} />
            </Field>
            <Field label="Instrucciones">
              <textarea className={inputCls} rows={2} value={w.instructions} onChange={(e) => set(i, { instructions: e.target.value })} />
            </Field>
            <Field label="Duración recomendada (segundos)">
              <input className={inputCls} inputMode="numeric" value={w.durationSec} onChange={(e) => set(i, { durationSec: intOr(e.target.value, 0) })} />
            </Field>
            <Field label="Demostración (URL de GIF, video o YouTube)" hint="Opcional. Vacío = demostración pendiente.">
              <input className={inputCls} value={w.demoUrl} onChange={(e) => set(i, { demoUrl: e.target.value.trim() })} placeholder="https://..." />
            </Field>
          </div>
        </div>
      ))}
      <Button onClick={() => onChange([...items, { id: uid(), name: "", muscle: "", instructions: "", durationSec: 30, demoUrl: "" }])}>
        <Plus size={18} /> Agregar estiramiento
      </Button>
    </div>
  );
}

/* ------------------------------ Etapa 2 ------------------------------ */

function NewExerciseModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (info: ExerciseInfo) => void }) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [equip, setEquip] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="Nuevo ejercicio">
      <div className="flex flex-col gap-3">
        <Field label="Nombre">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Grupo muscular">
          <input className={inputCls} value={group} onChange={(e) => setGroup(e.target.value)} />
        </Field>
        <Field label="Máquina o implemento">
          <input className={inputCls} value={equip} onChange={(e) => setEquip(e.target.value)} />
        </Field>
        <p className="text-xs text-zinc-500">La ficha técnica completa (pasos, demostración…) se edita en la Biblioteca.</p>
        <Button
          variant="primary"
          disabled={!name.trim()}
          onClick={() => {
            const info = newExerciseInfo({ name: name.trim(), muscleGroup: group.trim(), equipment: equip.trim() });
            saveExerciseInfo(info);
            onCreated(info);
            setName("");
            setGroup("");
            setEquip("");
          }}
        >
          Crear y agregar
        </Button>
      </div>
    </Modal>
  );
}

function ExerciseEditor({
  ex,
  index,
  library,
  onChange,
  tools,
}: {
  ex: RoutineExercise;
  index: number;
  library: ExerciseInfo[];
  onChange: (e: RoutineExercise) => void;
  tools: React.ReactNode;
}) {
  const info = library.find((l) => l.id === ex.exerciseId);
  const setSet = (i: number, patch: Partial<RoutineExercise["sets"][number]>) =>
    onChange({ ...ex, sets: ex.sets.map((s, k) => (k === i ? { ...s, ...patch } : s)) });

  return (
    <div className="rounded-xl border border-zinc-800 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-sm font-bold text-zinc-400">#{index + 1}</span>
          <p className="truncate font-bold">{info?.name ?? "Ejercicio eliminado de la biblioteca"}</p>
          <p className="text-xs text-zinc-500">{[info?.muscleGroup, info?.equipment].filter(Boolean).join(" · ")}</p>
        </div>
        {tools}
      </div>

      <div className="mb-1 grid grid-cols-[2rem_1fr_1fr_2.5rem] gap-2 text-xs font-semibold uppercase text-zinc-400">
        <span>Serie</span>
        <span>Reps objetivo</span>
        <span>Peso (kg)</span>
        <span />
      </div>
      {ex.sets.map((st, i) => (
        <div key={i} className="mb-2 grid grid-cols-[2rem_1fr_1fr_2.5rem] items-center gap-2">
          <span className="text-center font-bold">{i + 1}</span>
          <input className={inputCls} value={st.reps} onChange={(e) => setSet(i, { reps: e.target.value })} placeholder="12" />
          <input
            className={inputCls}
            inputMode="decimal"
            value={st.weight ?? ""}
            placeholder="—"
            onChange={(e) => {
              const t = e.target.value.replace(",", ".");
              const n = Number(t);
              setSet(i, { weight: t.trim() === "" ? null : Number.isFinite(n) ? n : st.weight });
            }}
          />
          <button
            type="button"
            aria-label="Quitar serie"
            className="rounded-lg bg-zinc-800 p-2 disabled:opacity-30"
            disabled={ex.sets.length <= 1}
            onClick={() => onChange({ ...ex, sets: ex.sets.filter((_, k) => k !== i) })}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <Button
        size="sm"
        className="mb-3 w-full"
        onClick={() => {
          const last = ex.sets[ex.sets.length - 1] ?? { reps: "", weight: null };
          onChange({ ...ex, sets: [...ex.sets, { ...last }] });
        }}
      >
        <Plus size={16} /> Agregar serie
      </Button>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Descanso entre series (s)">
          <input className={inputCls} inputMode="numeric" value={ex.restBetweenSetsSec} onChange={(e) => onChange({ ...ex, restBetweenSetsSec: intOr(e.target.value, 0) })} />
        </Field>
        <Field label="Descanso entre ejercicios (s)">
          <input className={inputCls} inputMode="numeric" value={ex.restAfterExerciseSec} onChange={(e) => onChange({ ...ex, restAfterExerciseSec: intOr(e.target.value, 0) })} />
        </Field>
      </div>
      <div className="mt-2">
        <Field label="Notas">
          <input className={inputCls} value={ex.notes} onChange={(e) => onChange({ ...ex, notes: e.target.value })} />
        </Field>
      </div>
    </div>
  );
}

/* ------------------------------ Circuito ------------------------------ */

function CircuitEditor({
  r,
  library,
  onChange,
}: {
  r: Routine;
  library: ExerciseInfo[];
  onChange: (c: CircuitConfig | null) => void;
}) {
  const c = r.circuit ?? null;
  const ids = new Set(c?.exerciseIds ?? []);
  const toggle = (id: string) => {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const exerciseIds = r.exercises.filter((e) => next.has(e.id)).map((e) => e.id);
    onChange(
      exerciseIds.length
        ? { exerciseIds, restBetweenExercisesSec: c?.restBetweenExercisesSec ?? 30, restAfterRoundSec: c?.restAfterRoundSec ?? 90 }
        : null,
    );
  };
  return (
    <div className="rounded-xl border border-sky-500/40 p-3">
      <p className="font-bold">Modo circuito</p>
      <p className="mb-2 text-xs text-zinc-400">
        Los ejercicios marcados se alternan: una serie de cada uno por ronda, en el orden de la rutina. El número de rondas es el número de series.
      </p>
      <div className="flex flex-col gap-1">
        {r.exercises.map((e) => (
          <label key={e.id} className="flex items-center gap-2 py-1">
            <input type="checkbox" className="h-5 w-5 accent-sky-400" checked={ids.has(e.id)} onChange={() => toggle(e.id)} />
            <span>{library.find((l) => l.id === e.exerciseId)?.name ?? "Ejercicio"}</span>
          </label>
        ))}
      </div>
      {c && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Field label="Entre ejercicios (s)">
            <input
              className={inputCls}
              inputMode="numeric"
              value={c.restBetweenExercisesSec}
              onChange={(e) => onChange({ ...c, restBetweenExercisesSec: intOr(e.target.value, 0) })}
            />
          </Field>
          <Field label="Al terminar ronda (s)">
            <input
              className={inputCls}
              inputMode="numeric"
              value={c.restAfterRoundSec}
              onChange={(e) => onChange({ ...c, restAfterRoundSec: intOr(e.target.value, 0) })}
            />
          </Field>
        </div>
      )}
      {c && c.exerciseIds.length < 2 && <p className="mt-2 text-xs text-amber-300">Marca al menos 2 ejercicios para formar un circuito.</p>}
    </div>
  );
}

/* ------------------------------ Editor ------------------------------ */

function Editor({ initial, isNew }: { initial: Routine; isNew: boolean }) {
  const router = useRouter();
  const s = useAppState();
  const [r, setR] = useState<Routine>(initial);
  const [tab, setTab] = useState<"info" | "warmup" | "main" | "stretch">("info");
  const [picker, setPicker] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  if (!s) return <Loading />;

  const change = (patch: Partial<Routine>) => {
    setR((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const addExercise = (exerciseId: string) => {
    const st = getState().settings;
    change({
      exercises: [
        ...r.exercises,
        {
          id: uid(),
          exerciseId,
          sets: [{ reps: "", weight: null }],
          restBetweenSetsSec: st.defaultRestBetweenSetsSec,
          restAfterExerciseSec: st.defaultRestAfterExerciseSec,
          notes: "",
        },
      ],
    });
  };

  const save = () => {
    if (!r.name.trim()) {
      alert("La rutina necesita un nombre.");
      setTab("info");
      return;
    }
    saveRoutine({ ...r, name: r.name.trim() });
    setDirty(false);
    router.push("/rutinas");
  };

  const tabs = [
    { k: "info", label: "Datos" },
    { k: "warmup", label: `Calent. (${r.warmup.length})` },
    { k: "main", label: `Principal (${r.exercises.length})` },
    { k: "stretch", label: `Estir. (${r.stretches.length})` },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={isNew ? "Nueva rutina" : "Editar rutina"}
        subtitle={dirty ? "Cambios sin guardar" : undefined}
        right={
          <Button variant="primary" onClick={save}>
            <Save size={18} /> Guardar
          </Button>
        }
      />

      <div className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-900 p-1">
        {tabs.map((t) => (
          <button
            key={t.k}
            type="button"
            className={cx("rounded-lg px-1 py-2 text-xs font-bold", tab === t.k ? "bg-lime-400 text-black" : "text-zinc-300")}
            onClick={() => setTab(t.k)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "info" && (
        <Card className="flex flex-col gap-3">
          <Field label="Nombre">
            <input className={inputCls} value={r.name} onChange={(e) => change({ name: e.target.value })} />
          </Field>
          <Field label="Grupo muscular">
            <input className={inputCls} value={r.muscleGroup} onChange={(e) => change({ muscleGroup: e.target.value })} />
          </Field>
          <Field label="Duración estimada (minutos)">
            <input className={inputCls} inputMode="numeric" value={r.estimatedMin} onChange={(e) => change({ estimatedMin: intOr(e.target.value, 0) })} />
          </Field>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Días de entrenamiento</span>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {WEEK_ORDER.map((d: Weekday) => {
                const on = r.days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    className={cx("rounded-lg py-2 text-sm font-bold", on ? "bg-lime-400 text-black" : "bg-zinc-800 text-zinc-300")}
                    onClick={() => change({ days: on ? r.days.filter((x) => x !== d) : ([...r.days, d].sort() as Weekday[]) })}
                  >
                    {WEEKDAYS_SHORT[d]}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="font-semibold">Días opcionales</span>
              <span className="block text-xs text-zinc-500">Suman a la racha si entrenas y no la rompen si no.</span>
            </span>
            <input
              type="checkbox"
              className="h-7 w-7 shrink-0 accent-lime-400"
              checked={!!r.optional}
              onChange={(e) => change({ optional: e.target.checked })}
            />
          </label>
        </Card>
      )}

      {tab === "warmup" && (
        <Card>
          <h2 className="mb-3 font-bold">Etapa 1 · Calentamiento</h2>
          <WarmupEditor items={r.warmup} onChange={(warmup) => change({ warmup })} />
        </Card>
      )}

      {tab === "main" && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">Etapa 2 · Entrenamiento principal</h2>
          {r.exercises.map((ex, i) => (
            <ExerciseEditor
              key={ex.id}
              ex={ex}
              index={i}
              library={s.library}
              onChange={(e) => change({ exercises: r.exercises.map((x) => (x.id === e.id ? e : x)) })}
              tools={
                <RowTools
                  onUp={() => change({ exercises: move(r.exercises, i, -1) })}
                  onDown={() => change({ exercises: move(r.exercises, i, 1) })}
                  onDelete={() =>
                    change({
                      exercises: r.exercises.filter((x) => x.id !== ex.id),
                      circuit: r.circuit
                        ? { ...r.circuit, exerciseIds: r.circuit.exerciseIds.filter((id) => id !== ex.id) }
                        : r.circuit,
                    })
                  }
                />
              }
            />
          ))}
          <CircuitEditor r={r} library={s.library} onChange={(circuit) => change({ circuit })} />
          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-zinc-700 p-3">
            <span className="text-sm font-bold">Agregar ejercicio</span>
            <select className={inputCls} value={picker} onChange={(e) => setPicker(e.target.value)}>
              <option value="">Elegir de la biblioteca…</option>
              {[...s.library]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                    {l.muscleGroup ? ` (${l.muscleGroup})` : ""}
                  </option>
                ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                disabled={!picker}
                onClick={() => {
                  addExercise(picker);
                  setPicker("");
                }}
              >
                <Plus size={18} /> Agregar
              </Button>
              <Button onClick={() => setNewOpen(true)}>Nuevo ejercicio</Button>
            </div>
          </div>
          <NewExerciseModal
            open={newOpen}
            onClose={() => setNewOpen(false)}
            onCreated={(info) => {
              addExercise(info.id);
              setNewOpen(false);
            }}
          />
        </Card>
      )}

      {tab === "stretch" && (
        <Card>
          <h2 className="mb-3 font-bold">Etapa 3 · Estiramiento</h2>
          <StretchEditor items={r.stretches} onChange={(stretches) => change({ stretches })} />
        </Card>
      )}

      <Button variant="primary" size="lg" onClick={save}>
        <Save /> Guardar rutina
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          if (!dirty || confirm("¿Salir sin guardar los cambios?")) router.push("/rutinas");
        }}
      >
        Cancelar
      </Button>
    </div>
  );
}

function EditorLoader() {
  const params = useSearchParams();
  const s = useAppState();
  // Estable entre renders: crear un ejercicio nuevo actualiza el store y no debe reiniciar el borrador.
  const [fresh] = useState(() => newRoutine());
  if (!s) return <Loading />;
  const id = params.get("id");
  const existing = id ? s.routines.find((r) => r.id === id) : undefined;
  if (id && !existing) return <p className="text-zinc-400">Rutina no encontrada.</p>;
  const initial = existing ? deepClone(existing) : fresh;
  return <Editor key={initial.id} initial={initial} isNew={!existing} />;
}

export default function EditRoutinePage() {
  return (
    <Suspense fallback={<Loading />}>
      <EditorLoader />
    </Suspense>
  );
}
