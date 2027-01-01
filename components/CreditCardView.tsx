"use client";
import { motion } from "framer-motion";
import { AlertTriangle, MoreHorizontal, Wifi } from "lucide-react";
import { Card as CardT } from "@/lib/types";
import { cardStatus } from "@/lib/finance";
import { fmtDate, mxn } from "@/lib/format";

type Status = ReturnType<typeof cardStatus>;

export function CreditCardView({
  card,
  st,
  selected,
  onClick,
  onMenu,
}: {
  card: CardT;
  st: Status;
  selected?: boolean;
  onClick?: () => void;
  onMenu?: () => void;
}) {
  const ratio = card.limit ? Math.min(1, Math.max(0, st.used / card.limit)) : 0;
  const pctUsed = Math.round(ratio * 100);
  const urgent = st.overdue || st.daysToDue <= 5;
  const displayName = card.name.toLowerCase().startsWith(card.bank.toLowerCase() + " ")
    ? card.name.slice(card.bank.length + 1)
    : card.name;

  return (
    <motion.div
      whileTap={{ scale: 0.988 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className={`relative w-full overflow-hidden rounded-[1.75rem] text-white ${
        selected ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""
      }`}
      style={{
        background: `radial-gradient(120% 90% at 10% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 55%), linear-gradient(140deg, ${card.color} 0%, ${card.color}dd 48%, #101218 100%)`,
        boxShadow: selected
          ? "0 18px 38px -14px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.28)"
          : "0 12px 28px -14px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.2)",
      }}
    >
      {/* Brillo metálico sutil estilo Apple Wallet */}
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/[0.08] blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-[1.75rem] border border-white/[0.14]"
        aria-hidden="true"
      />

      {/* Botón de tres puntos (hermano del botón principal, nunca anidado) */}
      {onMenu && (
        <button
          type="button"
          onClick={onMenu}
          aria-label={`Opciones de ${card.bank} ${displayName}`}
          className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-black/20 text-white backdrop-blur-md transition-colors hover:bg-black/35 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          style={{ border: "1px solid rgba(255,255,255,0.18)" }}
        >
          <MoreHorizontal size={20} aria-hidden="true" />
        </button>
      )}

      {/* Área táctil principal de la tarjeta */}
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className="relative block w-full p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
      >
        {/* Encabezado: banco + nombre + chip */}
        <div className={`flex items-start justify-between gap-3 ${onMenu ? "pr-11" : ""}`}>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium tracking-wide text-white/75">{card.bank}</p>
            <p className="truncate text-[18px] font-bold leading-snug tracking-tight">{displayName}</p>
          </div>
          <div className="mt-0.5 flex shrink-0 items-center gap-2">
            <svg width="24" height="18" viewBox="0 0 26 20" fill="none" aria-hidden="true" className="opacity-80">
              <rect x="0.75" y="0.75" width="24.5" height="18.5" rx="3.5" stroke="white" strokeOpacity="0.6" strokeWidth="1.2" fill="white" fillOpacity="0.14" />
              <path d="M9 1V19M17 1V19M1 7.5H9M17 7.5H25M1 12.5H9M17 12.5H25" stroke="white" strokeOpacity="0.45" strokeWidth="1" />
            </svg>
            <Wifi size={14} className="rotate-90 text-white/65" aria-hidden="true" />
          </div>
        </div>

        {/* Monto principal a pagar al corte */}
        <div className="mt-5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-white/70">A pagar al corte</p>
            <p className="num mt-0.5 text-[28px] font-bold leading-none tracking-tight">{mxn(st.statement)}</p>
          </div>
          <p className="num font-mono text-[13px] font-medium tracking-wider text-white/85">•••• {card.last4}</p>
        </div>

        {/* Barra de uso de crédito */}
        <div className="mt-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: ratio }}
              transition={{ type: "spring", stiffness: 180, damping: 24 }}
              className="h-full w-full origin-left rounded-full"
              style={{ background: ratio > 0.85 ? "#FBBF24" : "#FFFFFF" }}
            />
          </div>
          <div className="num mt-2 grid grid-cols-3 gap-1 text-[11px] text-white/85">
            <div className="min-w-0">
              <span className="block text-[10px] text-white/60">Usado ({pctUsed}%)</span>
              <span className="truncate font-semibold">{mxn(st.used, 0)}</span>
            </div>
            <div className="min-w-0 text-center">
              <span className="block text-[10px] text-white/60">Disponible</span>
              <span className="truncate font-semibold">{mxn(st.available, 0)}</span>
            </div>
            <div className="min-w-0 text-right">
              <span className="block text-[10px] text-white/60">Límite</span>
              <span className="truncate font-semibold">{mxn(card.limit, 0)}</span>
            </div>
          </div>
        </div>

        {/* Fechas de corte y límite */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/15 pt-3 text-[12px]">
          <span className="truncate text-white/75">
            Corte día {card.cutDay} · {st.graceDays}d de plazo
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
              urgent ? "bg-amber-400/20 text-amber-200" : "text-white/90"
            }`}
          >
            {urgent && <AlertTriangle size={12} aria-hidden="true" />}
            {st.overdue ? `Vencido (${fmtDate(st.due)})` : `Pagar: ${fmtDate(st.due)}`}
          </span>
        </div>
      </button>
    </motion.div>
  );
}
