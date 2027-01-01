"use client";
import { Card as CardT } from "@/lib/types";
import { cardStatus } from "@/lib/finance";
import { fmtDate, mxn } from "@/lib/format";

type Status = ReturnType<typeof cardStatus>;

export function CreditCardView({ card, st, selected, onClick }: { card: CardT; st: Status; selected?: boolean; onClick?: () => void }) {
  const ratio = card.limit ? st.used / card.limit : 0;
  return (
    <button
      onClick={onClick}
      className={`relative w-full overflow-hidden rounded-[1.6rem] p-5 text-left text-white shadow-lg transition active:scale-[0.98] ${selected ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""}`}
      style={{ background: `linear-gradient(135deg, ${card.color}, ${card.color}aa 60%, #000000aa)` }}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest opacity-80">{card.bank}</p>
          <p className="text-lg font-bold">{card.name}</p>
        </div>
        <p className="num text-sm opacity-90">•••• {card.last4}</p>
      </div>
      <div className="mt-5">
        <p className="text-[11px] uppercase tracking-wide opacity-75">A pagar al corte</p>
        <p className="num text-3xl font-bold">{mxn(st.statement)}</p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/25">
        <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
      <div className="num mt-2 flex justify-between text-xs opacity-90">
        <span>Usado {mxn(st.used, 0)}</span>
        <span>Disp. {mxn(st.available, 0)}</span>
        <span>Límite {mxn(card.limit, 0)}</span>
      </div>
      <div className="mt-3 flex justify-between text-xs">
        <span className="opacity-80">Corte: {fmtDate(st.lastCut)}</span>
        <span className={`font-semibold ${st.overdue || st.daysToDue <= 5 ? "text-amber-200" : ""}`}>Pagar antes: {fmtDate(st.due)}</span>
      </div>
    </button>
  );
}
