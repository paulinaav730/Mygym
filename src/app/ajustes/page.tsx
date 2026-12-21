"use client";

import { Bell, BookOpen, Download, ListChecks, RotateCcw, Upload, Volume2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { DaySchedule } from "@/components/DaySchedule";
import { Button, Card, Field, inputCls, Loading, PageHeader } from "@/components/ui";
import { beep, notificationPermission, requestNotificationPermission, showNotification, vibrate } from "@/lib/alerts";
import { buildBackup, parseBackup, type ImportResult } from "@/lib/backup";
import { restoreMyRoutines } from "@/lib/routines";
import { emptyState, getState, replaceState, update, updateSettings, useAppState } from "@/lib/store";
import { dateKey, linesToList } from "@/lib/utils";

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-center justify-between gap-3 py-2">
      <span>
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
      </span>
      <input type="checkbox" className="h-7 w-7 shrink-0 accent-calm-400" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function SettingsPage() {
  const s = useAppState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [perm, setPerm] = useState(() => (typeof window === "undefined" ? "default" : notificationPermission()));
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [msg, setMsg] = useState("");
  if (!s) return <Loading />;
  const st = s.settings;

  const exportData = () => {
    const blob = new Blob([buildBackup(getState())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mygym-respaldo-${dateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    setImportResult(parseBackup(text));
    if (fileRef.current) fileRef.current.value = "";
  };

  const applyRestToAll = () => {
    if (!confirm(`¿Aplicar ${st.defaultRestBetweenSetsSec} s entre series y ${st.defaultRestAfterExerciseSec} s entre ejercicios a TODOS los ejercicios de TODAS las rutinas?`)) return;
    update((x) => ({
      ...x,
      routines: x.routines.map((r) => ({
        ...r,
        exercises: r.exercises.map((e) => ({
          ...e,
          restBetweenSetsSec: x.settings.defaultRestBetweenSetsSec,
          restAfterExerciseSec: x.settings.defaultRestAfterExerciseSec,
        })),
      })),
    }));
    setMsg("Descansos aplicados a todas las rutinas.");
  };

  const intOr = (v: string, f: number) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : f;
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Configuración" />

      <Card className="flex flex-col gap-3">
        <Field label="Tu nombre (para el saludo)">
          <input className={inputCls} value={st.userName} onChange={(e) => updateSettings({ userName: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Link href="/rutinas" className="flex items-center justify-center gap-2 rounded-xl bg-zinc-800 p-3 font-bold">
            <ListChecks size={18} /> Editar rutinas
          </Link>
          <Link href="/biblioteca" className="flex items-center justify-center gap-2 rounded-xl bg-zinc-800 p-3 font-bold">
            <BookOpen size={18} /> Biblioteca
          </Link>
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Mis reglas</h2>
        <p className="mb-2 text-sm text-zinc-400">Se muestran en Inicio. Una por línea.</p>
        <textarea
          className={inputCls}
          rows={6}
          defaultValue={(st.rules ?? []).join("\n")}
          onBlur={(e) => updateSettings({ rules: linesToList(e.target.value) })}
        />
        <Button
          size="sm"
          variant="ghost"
          className="mt-3 w-full"
          onClick={() => {
            if (!confirm("¿Restaurar tus rutinas originales (Gimnasio v3)? Se reemplazan los cambios hechos a esas 6 rutinas y a sus fichas (se conservan el historial, las demás rutinas y las URLs de demostración).")) return;
            restoreMyRoutines();
            setMsg("Rutinas originales restauradas.");
          }}
        >
          <RotateCcw size={16} /> Restaurar mis rutinas originales
        </Button>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Días de entrenamiento</h2>
        {s.routines.length ? <DaySchedule s={s} /> : <p className="text-sm text-zinc-400">Crea una rutina para asignarla a días.</p>}
      </Card>

      <Card>
        <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
          <Bell size={20} /> Recordatorios
        </h2>
        <Toggle label="Activar recordatorios" checked={st.remindersEnabled} onChange={(v) => updateSettings({ remindersEnabled: v })} />
        <Field label="Horario de entrenamiento">
          <input type="time" className={inputCls} value={st.reminderTime} onChange={(e) => updateSettings({ reminderTime: e.target.value || "18:00", lastReminderDate: null })} />
        </Field>
        <div className="mt-3 rounded-xl bg-zinc-950 p-3 text-sm text-zinc-300">
          <p>
            Permiso de notificaciones:{" "}
            <b>
              {perm === "granted" ? "concedido" : perm === "denied" ? "bloqueado" : perm === "unsupported" ? "no compatible en este navegador" : "sin solicitar"}
            </b>
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Importante: esta versión no usa notificaciones push con servidor. El recordatorio se muestra a la hora indicada en un día de
            entrenamiento solo si MY GYM está abierta (o en segundo plano y el navegador la mantiene activa). Con la app cerrada no llegarán
            avisos. En iPhone las notificaciones requieren instalar la app en la pantalla de inicio (iOS 16.4+).
          </p>
          {perm === "denied" && <p className="mt-1 text-xs text-amber-300">Para activarlas, habilítalas en la configuración del navegador para este sitio.</p>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              disabled={perm === "granted" || perm === "unsupported"}
              onClick={async () => setPerm(await requestNotificationPermission())}
            >
              Permitir notificaciones
            </Button>
            <Button size="sm" disabled={perm !== "granted"} onClick={() => showNotification("MY GYM", "Así se verán tus recordatorios.")}>
              Probar
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
          <Volume2 size={20} /> Sonido y descansos
        </h2>
        <Toggle label="Aviso sonoro al terminar el descanso" checked={st.soundEnabled} onChange={(v) => updateSettings({ soundEnabled: v })} />
        <Toggle label="Vibración al terminar el descanso" hint="Solo en dispositivos compatibles (Android)" checked={st.vibrationEnabled} onChange={(v) => updateSettings({ vibrationEnabled: v })} />
        <Button size="sm" className="mb-3 w-full" onClick={() => { beep(); vibrate(); }}>
          Probar sonido
        </Button>
        <p className="mb-2 text-sm text-zinc-400">
          Descansos por defecto para ejercicios nuevos. Cada ejercicio puede tener su propio descanso en el editor de rutinas.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Entre series (s)">
            <input className={inputCls} inputMode="numeric" value={st.defaultRestBetweenSetsSec} onChange={(e) => updateSettings({ defaultRestBetweenSetsSec: intOr(e.target.value, 0) })} />
          </Field>
          <Field label="Entre ejercicios (s)">
            <input className={inputCls} inputMode="numeric" value={st.defaultRestAfterExerciseSec} onChange={(e) => updateSettings({ defaultRestAfterExerciseSec: intOr(e.target.value, 0) })} />
          </Field>
        </div>
        <Button size="sm" variant="ghost" className="mt-2 w-full" onClick={applyRestToAll} disabled={!s.routines.length}>
          Aplicar estos descansos a todas las rutinas
        </Button>
      </Card>

      <Card>
        <h2 className="mb-2 text-lg font-bold">Datos</h2>
        <p className="mb-3 text-sm text-zinc-400">Tus datos se guardan solo en este dispositivo. Exporta un respaldo con frecuencia.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={exportData}>
            <Download size={18} /> Exportar
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload size={18} /> Importar
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

        {importResult && (
          <div className={`mt-3 rounded-xl p-3 text-sm ${importResult.ok ? "bg-calm-400/10" : "bg-red-600/20"}`}>
            {importResult.ok ? (
              <>
                <p className="font-bold">Respaldo válido</p>
                <p>{importResult.summary}</p>
                <p className="mt-1 text-amber-300">Importar reemplazará TODOS los datos actuales.</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button size="sm" onClick={() => setImportResult(null)}>Cancelar</Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      replaceState(importResult.state!);
                      setImportResult(null);
                      setMsg("Datos importados correctamente.");
                    }}
                  >
                    Reemplazar datos
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="font-bold">No se puede importar:</p>
                <ul className="list-disc pl-5">
                  {importResult.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        <Button
          variant="danger"
          className="mt-4 w-full"
          onClick={() => {
            if (!confirm("¿Borrar TODOS los datos (rutinas, historial, configuración)? Esta acción no se puede deshacer.")) return;
            if (prompt('Escribe BORRAR para confirmar') !== "BORRAR") return;
            replaceState(emptyState());
            setMsg("Datos reiniciados.");
          }}
        >
          <RotateCcw size={18} /> Reiniciar todos los datos
        </Button>
        {msg && <p className="mt-3 text-sm font-semibold text-calm-400">{msg}</p>}
      </Card>

      <p className="text-center text-xs text-zinc-600">MY GYM · v1.0</p>
    </div>
  );
}
