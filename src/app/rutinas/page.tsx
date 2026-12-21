"use client";

import { BookOpen, Copy, Pencil, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DaySchedule } from "@/components/DaySchedule";
import { Button, Card, Empty, Loading, PageHeader } from "@/components/ui";
import { deleteRoutine, duplicateRoutine } from "@/lib/routines";
import { useAppState } from "@/lib/store";
import { WEEK_ORDER, WEEKDAYS_SHORT } from "@/lib/utils";
import { startWorkout } from "@/lib/workout";

export default function RoutinesPage() {
  const s = useAppState();
  const router = useRouter();
  if (!s) return <Loading />;

  const start = (id: string) => {
    if (s.activeSession) {
      router.push("/entrenar");
      return;
    }
    if (startWorkout(id)) router.push("/entrenar");
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Mis rutinas"
        subtitle={`${s.routines.length} rutinas`}
        right={
          <Link href="/biblioteca" className="flex items-center gap-1 rounded-xl bg-zinc-800 px-3 py-2 text-sm font-bold">
            <BookOpen size={16} /> Biblioteca
          </Link>
        }
      />

      <Button variant="primary" size="lg" onClick={() => router.push("/rutinas/editar")}>
        <Plus /> Nueva rutina
      </Button>

      {s.routines.length === 0 && <Empty>No hay rutinas todavía. Crea una o pide que se incorporen tus rutinas.</Empty>}

      {s.routines.map((r) => (
        <Card key={r.id}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">{r.name || "Sin nombre"}</h2>
              <p className="text-sm text-zinc-400">
                {r.muscleGroup || "—"} · ~{r.estimatedMin} min
              </p>
              <p className="text-sm text-zinc-400">
                {r.warmup.length} calentamiento · {r.exercises.length} ejercicios · {r.stretches.length} estiramientos
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {r.days.length ? (
                  WEEK_ORDER.filter((d) => r.days.includes(d)).map((d) => (
                    <span key={d} className="rounded-full bg-lime-400/15 px-2 py-0.5 text-xs font-bold text-lime-400">
                      {WEEKDAYS_SHORT[d]}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-zinc-500">Sin día asignado</span>
                )}
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            <Button size="sm" variant="primary" onClick={() => start(r.id)} aria-label="Iniciar">
              <Play size={16} />
            </Button>
            <Button size="sm" onClick={() => router.push(`/rutinas/editar?id=${r.id}`)} aria-label="Editar">
              <Pencil size={16} />
            </Button>
            <Button size="sm" onClick={() => duplicateRoutine(r.id)} aria-label="Duplicar">
              <Copy size={16} />
            </Button>
            <Button
              size="sm"
              variant="danger"
              aria-label="Eliminar"
              onClick={() => {
                if (confirm(`¿Eliminar la rutina "${r.name}"? El historial se conserva.`)) deleteRoutine(r.id);
              }}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </Card>
      ))}

      {s.routines.length > 0 && (
        <Card>
          <h2 className="mb-1 text-lg font-bold">Asignar rutinas a días</h2>
          <DaySchedule s={s} />
        </Card>
      )}
    </div>
  );
}
