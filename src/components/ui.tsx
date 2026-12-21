"use client";

import { X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cx } from "@/lib/utils";

export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    const onVis = () => setNow(Date.now());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [intervalMs]);
  return now;
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-2xl border border-zinc-800 bg-zinc-900 p-4", className)}>
      {children}
    </section>
  );
}

type BtnVariant = "primary" | "secondary" | "danger" | "ghost" | "success";

const variants: Record<BtnVariant, string> = {
  primary: "bg-lime-400 text-black hover:bg-lime-300 active:bg-lime-500",
  success: "bg-emerald-500 text-black hover:bg-emerald-400",
  secondary: "bg-zinc-800 text-zinc-100 hover:bg-zinc-700 active:bg-zinc-600",
  danger: "bg-red-600 text-white hover:bg-red-500",
  ghost: "bg-transparent text-zinc-300 hover:bg-zinc-800",
};

export function Button({
  children,
  variant = "secondary",
  size = "md",
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizes = {
    sm: "min-h-9 px-3 text-sm",
    md: "min-h-11 px-4 text-base",
    lg: "min-h-14 px-5 text-lg",
    xl: "min-h-16 px-6 text-xl",
  };
  return (
    <button
      type="button"
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Entrada numérica con botones grandes de - / +. Permite vacío (null). */
export function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  label,
  unit,
  allowNull = true,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  step?: number;
  min?: number;
  label?: string;
  unit?: string;
  allowNull?: boolean;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value === null ? "" : String(value);

  const set = (v: number | null) => {
    onChange(v);
    setText(v === null ? "" : String(v));
  };
  const bump = (d: number) => {
    const base = value ?? 0;
    const next = Math.max(min, Math.round((base + d) * 100) / 100);
    set(next);
  };

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
          {label}
          {unit ? ` (${unit})` : ""}
        </span>
      )}
      <div className="flex items-stretch overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950">
        <button
          type="button"
          aria-label="Disminuir"
          className="w-11 shrink-0 bg-zinc-800 text-2xl font-bold active:bg-zinc-700"
          onClick={() => bump(-step)}
        >
          −
        </button>
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <input
            inputMode="decimal"
            className="w-full min-w-0 bg-transparent py-2 text-center text-2xl font-bold outline-none"
            value={shown}
            placeholder="—"
            onFocus={() => {
              setText(value === null ? "" : String(value));
              setFocused(true);
            }}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              const t = e.target.value.replace(",", ".");
              setText(t);
              if (t.trim() === "") {
                if (allowNull) onChange(null);
                return;
              }
              const n = Number(t);
              if (Number.isFinite(n) && n >= min) onChange(n);
            }}
          />
        </div>
        <button
          type="button"
          aria-label="Aumentar"
          className="w-11 shrink-0 bg-zinc-800 text-2xl font-bold active:bg-zinc-700"
          onClick={() => bump(step)}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl border border-zinc-800 bg-zinc-900 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 p-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Cerrar" className="rounded-lg p-2 hover:bg-zinc-800" onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{label}</span>
      {children}
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base outline-none focus:border-lime-400";

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx("h-2.5 w-full overflow-hidden rounded-full bg-zinc-800", className)}>
      <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Loading() {
  return <div className="p-8 text-center text-zinc-500">Cargando…</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-zinc-700 p-6 text-center text-zinc-400">{children}</div>;
}
