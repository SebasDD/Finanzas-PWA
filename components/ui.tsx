"use client";
import { ReactNode, useEffect } from "react";
import { Moon, Sun, X } from "lucide-react";
import { useState } from "react";

export const Card = ({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <div onClick={onClick} className={`card ${onClick ? "cursor-pointer active:scale-[0.99] transition" : ""} ${className}`}>{children}</div>
);

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between pb-4 pt-2">
      <div>
        {sub && <p className="text-xs font-medium uppercase tracking-wide text-mute">{sub}</p>}
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      </div>
      <div className="flex items-center gap-2">{right}</div>
    </header>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal>
      <div className="absolute inset-0 animate-fade bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[92dvh] w-full animate-up overflow-y-auto rounded-t-[2rem] bg-surface px-5 pt-3 shadow-2xl" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 20px)" }}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-full bg-surface2"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-2xl bg-surface2 p-1">
      {options.map((o) => (
        <button key={String(o.v)} onClick={() => onChange(o.v)} className={`flex-1 rounded-xl px-2 py-2 text-sm font-semibold transition ${value === o.v ? "bg-surface shadow text-ink" : "text-mute"}`}>
          {o.l}
        </button>
      ))}
    </div>
  );
}

export const Bar = ({ value, color = "rgb(var(--accent))" }: { value: number; color?: string }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-surface2">
    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }} />
  </div>
);

export const Empty = ({ text }: { text: string }) => <p className="py-6 text-center text-sm text-mute">{text}</p>;

export const SectionTitle = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-2 mt-6 flex items-center justify-between px-1">
    <h2 className="text-lg font-bold">{children}</h2>
    {right}
  </div>
);

export const Pnl = ({ v, children }: { v: number; children: ReactNode }) => (
  <span className={`num ${v >= 0 ? "text-emerald-500" : "text-rose-500"}`}>{children}</span>
);

export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      aria-label="Cambiar tema"
      className="grid h-10 w-10 place-items-center rounded-full bg-surface border border-line/70 active:scale-90 transition"
      onClick={() => {
        const n = !dark;
        setDark(n);
        document.documentElement.classList.toggle("dark", n);
        localStorage.setItem("theme", n ? "dark" : "light");
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export const Select = ({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: ReactNode }) => (
  <select className="input appearance-none" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
);
