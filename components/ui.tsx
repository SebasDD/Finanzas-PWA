"use client";
import { ReactNode, useEffect, useId, useState } from "react";
import { AnimatePresence, motion, PanInfo, useDragControls } from "framer-motion";
import { ChevronDown, Moon, Sun, X } from "lucide-react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Card({
  children,
  className = "",
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`card block w-full text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${className}`}
      >
        {children}
      </button>
    );
  }
  return <div className={`card ${className}`}>{children}</div>;
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 pb-4 pt-1">
      <div className="min-w-0">
        {sub && <p className="truncate text-[13px] font-medium text-mute first-letter:uppercase">{sub}</p>}
        <h1 className="truncate text-[28px] font-bold leading-tight tracking-tight text-ink">{title}</h1>
      </div>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </header>
  );
}

export function Sheet({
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
  const dragControls = useDragControls();
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const onDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 450) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36, mass: 0.85 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={onDragEnd}
            className="relative flex max-h-[92dvh] w-full max-w-[460px] flex-col rounded-t-[2rem] bg-surface shadow-2xl"
            style={{
              borderTop: "1px solid var(--glass-border)",
              boxShadow: "0 -12px 40px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 var(--glass-highlight)",
            }}
          >
            {/* Zona deslizable estilo iOS */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="shrink-0 cursor-grab touch-none select-none px-5 pb-2 pt-3 active:cursor-grabbing"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-mute/30" aria-hidden="true" />
              <div className="flex items-center justify-between gap-2">
                <h2 id={titleId} className="truncate text-[19px] font-bold tracking-tight text-ink">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar panel"
                  className="grid h-11 w-11 -mr-1.5 shrink-0 place-items-center rounded-full bg-surface2 text-mute transition-colors hover:text-ink active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              className="flex-1 overflow-y-auto overscroll-contain px-5 pt-1"
              style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { v: T; l: string }[];
  onChange: (v: T) => void;
}) {
  const groupId = useId();
  return (
    <div
      className="flex gap-1 rounded-2xl bg-surface2 p-1"
      style={{ border: "1px solid var(--glass-border)" }}
      role="tablist"
    >
      {options.map((o) => {
        const active = value === o.v;
        return (
          <button
            key={String(o.v)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.v)}
            className={`relative flex min-h-[40px] flex-1 items-center justify-center rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
              active ? "text-ink" : "text-mute hover:text-ink/80"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${groupId}`}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-surface shadow-sm"
                style={{
                  border: "1px solid var(--glass-border)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.16), inset 0 1px 0 var(--glass-highlight)",
                }}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 truncate">{o.l}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Bar({
  value,
  color = "rgb(var(--accent))",
  trackClassName = "bg-surface2",
  height = "h-2",
}: {
  value: number;
  color?: string;
  trackClassName?: string;
  height?: string;
}) {
  const clamped = Math.min(1, Math.max(0, value || 0));
  return (
    <div className={`${height} w-full overflow-hidden rounded-full ${trackClassName}`}>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped }}
        transition={{ type: "spring", stiffness: 180, damping: 24 }}
        className="h-full w-full origin-left rounded-full"
        style={{ background: color }}
      />
    </div>
  );
}

export function Empty({ text, icon }: { text: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      {icon && <div className="grid h-11 w-11 place-items-center rounded-2xl bg-surface2 text-mute">{icon}</div>}
      <p className="max-w-[260px] text-sm leading-relaxed text-mute">{text}</p>
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-7 flex items-center justify-between gap-2 px-0.5">
      <h2 className="text-[17px] font-bold tracking-tight text-ink">{children}</h2>
      {right}
    </div>
  );
}

export const Pnl = ({ v, children }: { v: number; children: ReactNode }) => (
  <span className={`num font-semibold ${v >= 0 ? "text-emerald-500" : "text-rose-500"}`}>{children}</span>
);

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: "positive" | "negative" | "warn" | "accent" | "neutral";
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    positive: "bg-emerald-500/12 text-emerald-500 border-emerald-500/20",
    negative: "bg-rose-500/12 text-rose-500 border-rose-500/20",
    warn: "bg-amber-500/14 text-amber-500 border-amber-500/25",
    accent: "bg-accent/12 text-accent border-accent/20",
    neutral: "bg-surface2 text-mute border-line/60",
  }[tone];
  return (
    <span className={`num inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles} ${className}`}>
      {children}
    </span>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      type="button"
      aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      className="icon-btn"
      onClick={() => {
        const n = !dark;
        setDark(n);
        document.documentElement.classList.toggle("dark", n);
        localStorage.setItem("theme", n ? "dark" : "light");
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "sun" : "moon"}
          initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
          transition={{ duration: 0.16 }}
        >
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function Select({
  id,
  value,
  onChange,
  children,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        className="input appearance-none pr-10"
        style={{ appearance: "none", WebkitAppearance: "none", MozAppearance: "none" }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <ChevronDown
        size={17}
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-mute"
      />
    </div>
  );
}

export function Lightbox({ src, alt = "Comprobante", onClose }: { src: string | null; alt?: string; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [src, onClose]);

  return (
    <AnimatePresence>
      {src && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label="Vista previa del comprobante"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <button
            type="button"
            aria-label="Cerrar imagen"
            onClick={onClose}
            className="fixed right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            style={{ top: "max(env(safe-area-inset-top), 16px)" }}
          >
            <X size={20} aria-hidden="true" />
          </button>
          <motion.img
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            src={src}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[84dvh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
