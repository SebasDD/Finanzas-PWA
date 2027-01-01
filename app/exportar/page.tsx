"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, MessageCircle, Share2 } from "lucide-react";
import Link from "next/link";
import { Card, PageHeader, Segmented, Select } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildPdf, buildText, downloadBlob, sharePdf, shareText } from "@/lib/export";
import { addMonths, fmtDate, iso, mxn, today } from "@/lib/format";

type Section = "all" | "papas" | "own" | "msi";

export default function Exportar() {
  const { db } = useStore();
  const initial = (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("s")) === "papas" ? "papas" : "all";
  const [section, setSection] = useState<Section>(initial);
  const [from, setFrom] = useState(iso(addMonths(today(), -1)));
  const [to, setTo] = useState(iso(today()));
  const [cardId, setCardId] = useState("all");
  const [onlyPending, setOnlyPending] = useState(true);
  const [busy, setBusy] = useState(false);

  const items = useMemo(
    () =>
      db.expenses.filter((e) => {
        if (e.date < from || e.date > to) return false;
        if (cardId !== "all" && e.cardId !== cardId) return false;
        if (section === "papas" && (!e.forParents || (onlyPending && e.reimbursed))) return false;
        if (section === "own" && e.forParents) return false;
        if (section === "msi" && !e.msiMonths) return false;
        return true;
      }).sort((a, b) => a.date.localeCompare(b.date)),
    [db.expenses, from, to, cardId, section, onlyPending]
  );
  const total = items.reduce((s, e) => s + e.amount, 0);
  const title = { all: "Reporte de compras", papas: "Compras para mis papás", own: "Gastos personales", msi: "Compras a MSI" }[section];
  const input = { title, subtitle: `${fmtDate(from)} – ${fmtDate(to)}${cardId !== "all" ? " · " + (db.cards.find((c) => c.id === cardId)?.name ?? "") : ""}`, items, cards: db.cards };
  const fname = `${title.replace(/\s+/g, "-").toLowerCase()}-${to}.pdf`;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Exportar" sub="PDF y compartir" right={<Link href="/" className="grid h-10 w-10 place-items-center rounded-full border border-line/70 bg-surface"><ArrowLeft size={18} /></Link>} />
      <Card>
        <label className="label !mt-0">Sección</label>
        <Segmented value={section} onChange={setSection} options={[{ v: "all", l: "Todo" }, { v: "papas", l: "Papás" }, { v: "own", l: "Propios" }, { v: "msi", l: "MSI" }]} />
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Desde</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label className="label">Hasta</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        </div>
        <label className="label">Tarjeta</label>
        <Select value={cardId} onChange={setCardId}><option value="all">Todas</option>{db.cards.map((c) => <option key={c.id} value={c.id}>{c.bank} {c.name} ••{c.last4}</option>)}</Select>
        {section === "papas" && (
          <label className="mt-3 flex items-center justify-between text-sm"><span>Sólo pendientes de reembolso</span><input type="checkbox" className="h-5 w-5 accent-indigo-500" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} /></label>
        )}
      </Card>

      <Card className="mt-3 py-1">
        {items.length === 0 && <p className="py-6 text-center text-sm text-mute">Sin compras con estos filtros</p>}
        {items.map((e) => (
          <div key={e.id} className="row text-sm">
            <div><p className="font-semibold">{e.concept}{e.receipt && " 📎"}</p><p className="text-xs text-mute">{fmtDate(e.date)}</p></div>
            <p className="num font-semibold">{mxn(e.amount)}</p>
          </div>
        ))}
        <div className="flex justify-between border-t border-line py-3 text-base font-bold"><span>Total ({items.length})</span><span className="num text-accent">{mxn(total)}</span></div>
      </Card>

      <div className="mt-4 space-y-2">
        <button disabled={!items.length || busy} className="btn btn-primary w-full" onClick={() => run(async () => downloadBlob(await buildPdf(input), fname))}><Download size={16} />Descargar PDF</button>
        <button disabled={!items.length || busy} className="btn btn-ghost w-full" onClick={() => run(async () => sharePdf(await buildPdf(input), fname, title).catch(() => {}))}><Share2 size={16} />Compartir PDF (WhatsApp / iOS)</button>
        <button disabled={!items.length} className="btn w-full bg-emerald-500 text-white" onClick={() => shareText(buildText(input))}><MessageCircle size={16} />Compartir resumen en texto</button>
      </div>
      {busy && <p className="mt-3 text-center text-xs text-mute">Generando PDF…</p>}
    </>
  );
}
