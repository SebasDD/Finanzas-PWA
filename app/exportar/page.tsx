"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, Loader2, MessageCircle, Paperclip, Share2 } from "lucide-react";
import Link from "next/link";
import { Badge, Card, Empty, PageHeader, PageShell, SectionTitle, Segmented, Select } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildPdf, buildText, downloadBlob, sharePdf, shareText } from "@/lib/export";
import { addMonths, fmtDate, iso, mxn, today } from "@/lib/format";

type Section = "all" | "papas" | "own" | "msi";

export default function Exportar() {
  const { db } = useStore();
  const initial =
    (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("s")) === "papas"
      ? "papas"
      : "all";
  const [section, setSection] = useState<Section>(initial);
  const [from, setFrom] = useState(iso(addMonths(today(), -1)));
  const [to, setTo] = useState(iso(today()));
  const [cardId, setCardId] = useState("all");
  const [onlyPending, setOnlyPending] = useState(true);
  const [busy, setBusy] = useState(false);

  const items = useMemo(
    () =>
      db.expenses
        .filter((e) => {
          if (e.date < from || e.date > to) return false;
          if (cardId !== "all" && e.cardId !== cardId) return false;
          if (section === "papas" && (!e.forParents || (onlyPending && e.reimbursed))) return false;
          if (section === "own" && e.forParents) return false;
          if (section === "msi" && !e.msiMonths) return false;
          return true;
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [db.expenses, from, to, cardId, section, onlyPending]
  );

  const total = items.reduce((s, e) => s + e.amount, 0);
  const ticketsCount = items.filter((e) => e.receipt).length;
  const title = {
    all: "Reporte de compras",
    papas: "Compras para mis papás",
    own: "Gastos personales",
    msi: "Compras a MSI",
  }[section];
  const input = {
    title,
    subtitle: `${fmtDate(from)} – ${fmtDate(to)}${
      cardId !== "all" ? " · " + (db.cards.find((c) => c.id === cardId)?.name ?? "") : ""
    }`,
    items,
    cards: db.cards,
  };
  const fname = `${title.replace(/\s+/g, "-").toLowerCase()}-${to}.pdf`;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="Exportar"
        sub="PDF y WhatsApp"
        right={
          <Link href="/" aria-label="Volver al inicio" className="icon-btn">
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
        }
      />

      {/* Filtros */}
      <Card>
        <p className="label !mt-0">Sección</p>
        <Segmented
          value={section}
          onChange={setSection}
          options={[
            { v: "all", l: "Todo" },
            { v: "papas", l: "Papás" },
            { v: "own", l: "Propios" },
            { v: "msi", l: "MSI" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="exp-from" className="label">
              Desde
            </label>
            <input
              id="exp-from"
              type="date"
              className="input num"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="exp-to" className="label">
              Hasta
            </label>
            <input
              id="exp-to"
              type="date"
              className="input num"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>
        <label htmlFor="exp-card" className="label">
          Tarjeta
        </label>
        <Select id="exp-card" value={cardId} onChange={setCardId}>
          <option value="all">Todas las tarjetas</option>
          {db.cards.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name.toLowerCase().startsWith(c.bank.toLowerCase()) ? c.name : `${c.bank} ${c.name}`} ••{c.last4}
            </option>
          ))}
        </Select>
        {section === "papas" && (
          <label
            htmlFor="exp-pending"
            className="mt-3.5 flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-2.5 text-sm"
            style={{ border: "1px solid var(--glass-border)" }}
          >
            <span className="font-medium text-ink">Solo pendientes de reembolso</span>
            <input
              id="exp-pending"
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-blue-500"
              checked={onlyPending}
              onChange={(e) => setOnlyPending(e.target.checked)}
            />
          </label>
        )}
      </Card>

      {/* Acciones destacadas de exportación y compartir */}
      <div className="mt-3.5 space-y-2.5">
        <button
          type="button"
          disabled={!items.length || busy}
          className="btn btn-primary w-full py-3.5 text-[15px]"
          onClick={() => run(async () => sharePdf(await buildPdf(input), fname, title).catch(() => {}))}
        >
          {busy ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
          {busy ? "Generando PDF…" : "Compartir PDF (WhatsApp / iOS)"}
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!items.length || busy}
            className="btn btn-ghost w-full"
            onClick={() => run(async () => downloadBlob(await buildPdf(input), fname))}
          >
            <Download size={15} aria-hidden="true" />
            Descargar PDF
          </button>
          <button
            type="button"
            disabled={!items.length}
            className="btn w-full bg-emerald-600 text-white hover:bg-emerald-500"
            onClick={() => shareText(buildText(input))}
          >
            <MessageCircle size={15} aria-hidden="true" />
            Texto WhatsApp
          </button>
        </div>
      </div>

      {/* Vista previa del reporte */}
      <SectionTitle
        right={
          ticketsCount > 0 ? (
            <Badge tone="accent">
              <Paperclip size={11} aria-hidden="true" />
              {ticketsCount} ticket{ticketsCount === 1 ? "" : "s"}
            </Badge>
          ) : undefined
        }
      >
        Vista previa ({items.length})
      </SectionTitle>
      <Card className="!py-1">
        {items.length === 0 ? (
          <Empty text="Sin compras con los filtros seleccionados." />
        ) : (
          <>
            {items.map((e) => (
              <div key={e.id} className="row text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  {e.receipt && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={e.receipt}
                      alt=""
                      width={32}
                      height={32}
                      className="h-8 w-8 shrink-0 rounded-lg border border-line/70 object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{e.concept}</p>
                    <p className="text-xs text-mute">{fmtDate(e.date)}</p>
                  </div>
                </div>
                <p className="num shrink-0 font-semibold text-ink">{mxn(e.amount)}</p>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-line py-3.5 text-base font-bold">
              <span className="text-ink">Total</span>
              <span className="num text-[18px] text-accent">{mxn(total)}</span>
            </div>
          </>
        )}
      </Card>
    </PageShell>
  );
}
