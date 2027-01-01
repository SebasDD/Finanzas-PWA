"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Check, CheckCircle2, FileText, HeartHandshake, Share2, Trash2, X } from "lucide-react";
import { Badge, Card, Empty, Lightbox, PageHeader, PageShell, SectionTitle, Segmented, Select, Sheet } from "@/components/ui";
import { useStore } from "@/lib/store";
import { compressImage } from "@/lib/image";
import { ParentLink } from "@/components/ParentLink";
import { fmtDate, mxn } from "@/lib/format";

export default function Papas() {
  const { db, attachReceipt, reimburse, deleteExpense } = useStore();
  const [tab, setTab] = useState<"pending" | "paid">("pending");
  const [selected, setSelected] = useState<string[]>([]);
  const [sheet, setSheet] = useState<string[] | null>(null);
  const [view, setView] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const targetId = useRef<string>("");

  const all = db.expenses.filter((e) => e.forParents);
  const pending = all.filter((e) => !e.reimbursed).sort((a, b) => b.date.localeCompare(a.date));
  const paid = all.filter((e) => e.reimbursed).sort((a, b) => (b.reimbursedAt ?? "").localeCompare(a.reimbursedAt ?? ""));
  const total = pending.reduce((s, e) => s + e.amount, 0);
  const selTotal = pending.filter((e) => selected.includes(e.id)).reduce((s, e) => s + e.amount, 0);
  const list = tab === "pending" ? pending : paid;
  const cardOf = (id?: string) => db.cards.find((c) => c.id === id);
  const accOf = (id?: string) => db.accounts.find((a) => a.id === id);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const onFile = async (f?: File) => {
    if (!f || !targetId.current) return;
    attachReceipt(targetId.current, await compressImage(f));
  };

  return (
    <PageShell>
      <PageHeader
        title="Papás"
        sub="Gastos reembolsables"
        right={
          <Link href="/exportar?s=papas" className="btn btn-ghost !rounded-full !px-3.5">
            <FileText size={15} aria-hidden="true" />
            Exportar
          </Link>
        }
      />

      {/* Hero Por cobrar */}
      <section
        aria-label="Total pendiente de reembolso"
        className="relative overflow-hidden rounded-[1.85rem] bg-surface p-5"
        style={{
          border: "1px solid var(--glass-border)",
          backgroundImage: "radial-gradient(110% 85% at 0% 0%, rgba(245, 158, 11, 0.14) 0%, transparent 60%)",
          boxShadow: "var(--card-shadow), inset 0 1px 0 var(--glass-highlight)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-mute">Total por cobrar</p>
          <Badge tone={pending.length > 0 ? "warn" : "positive"}>
            {pending.length} pendiente{pending.length === 1 ? "" : "s"}
          </Badge>
        </div>
        <p className="num mt-2 text-[36px] font-extrabold leading-none tracking-tight text-ink">{mxn(total)}</p>
        <p className="mt-2.5 text-xs leading-relaxed text-mute">
          Incluidas en la deuda de tu tarjeta y excluidas de tus gastos personales.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={pending.length === 0}
            className="btn btn-primary w-full whitespace-nowrap !px-3 text-[13px]"
            onClick={() => setSheet(pending.map((e) => e.id))}
          >
            <Check size={15} aria-hidden="true" />
            Marcar pagado
          </button>
          <Link href="/exportar?s=papas" className="btn btn-ghost w-full whitespace-nowrap !px-3 text-[13px]">
            <Share2 size={15} aria-hidden="true" />
            Compartir PDF
          </Link>
        </div>
      </section>

      <ParentLink />

      <div className="mt-5">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { v: "pending", l: `Pendientes (${pending.length})` },
            { v: "paid", l: `Reembolsadas (${paid.length})` },
          ]}
        />
      </div>

      <SectionTitle>{tab === "pending" ? "Compras por cobrar" : "Historial reembolsado"}</SectionTitle>
      <Card className="!py-1">
        {list.length === 0 ? (
          <Empty
            icon={tab === "pending" ? <CheckCircle2 size={20} className="text-emerald-500" aria-hidden="true" /> : <HeartHandshake size={20} aria-hidden="true" />}
            text={
              tab === "pending"
                ? "Todo al corriente. Registra una compra con el botón + eligiendo Papás."
                : "Aquí aparecerán las compras que ya fueron reembolsadas."
            }
          />
        ) : (
          list.map((e) => {
            const c = cardOf(e.cardId);
            const a = accOf(e.accountId);
            const checked = selected.includes(e.id);
            return (
              <div key={e.id} className="row !items-start">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  {tab === "pending" && (
                    <label className="flex h-11 w-9 -ml-1.5 shrink-0 cursor-pointer items-center justify-center">
                      <input
                        type="checkbox"
                        aria-label={`Seleccionar ${e.concept}`}
                        className="h-5 w-5 accent-blue-500"
                        checked={checked}
                        onChange={() => toggle(e.id)}
                      />
                    </label>
                  )}

                  {/* Miniatura de ticket cuando existe */}
                  {e.receipt && (
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setView(e.receipt!)}
                        aria-label={`Ver comprobante de ${e.concept}`}
                        className="block overflow-hidden rounded-xl border border-line/80 bg-surface2 transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={e.receipt} alt={`Ticket de ${e.concept}`} width={48} height={48} className="h-12 w-12 object-cover" />
                      </button>
                      {tab === "pending" && (
                        <button
                          type="button"
                          aria-label={`Quitar ticket de ${e.concept}`}
                          onClick={() => attachReceipt(e.id, undefined)}
                          className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-surface text-mute shadow ring-1 ring-line hover:text-rose-500"
                        >
                          <X size={11} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-ink">{e.concept}</p>
                    <p className="mt-0.5 truncate text-xs text-mute">
                      {fmtDate(e.date)}
                      {c ? ` — ${c.bank} ••${c.last4}` : a ? ` — ${a.name}` : ""}
                      {e.reimbursed && e.reimbursedAt ? ` — pagado ${fmtDate(e.reimbursedAt)}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {!e.receipt ? (
                        <button
                          type="button"
                          onClick={() => {
                            targetId.current = e.id;
                            fileRef.current?.click();
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-surface2 px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                        >
                          <Camera size={13} aria-hidden="true" />
                          Adjuntar ticket
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setView(e.receipt!)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-surface2 px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-surface2/80"
                        >
                          Ver ticket
                        </button>
                      )}
                      {tab === "pending" && (
                        <button
                          type="button"
                          onClick={() => setSheet([e.id])}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-500 transition-colors hover:bg-emerald-500/20"
                        >
                          <Check size={12} aria-hidden="true" />
                          Marcar pagado
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end">
                  <p className="num text-[15px] font-bold text-ink">{mxn(e.amount)}</p>
                  {tab === "pending" && (
                    <button
                      type="button"
                      aria-label={`Eliminar ${e.concept}`}
                      className="mt-1 grid h-11 w-11 -mr-2 place-items-center rounded-xl text-mute transition-colors hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                      onClick={() => confirm("¿Eliminar compra?") && deleteExpense(e.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </Card>

      {/* Sin atributo capture: iOS ofrece "Tomar foto" o "Fototeca" */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Barra flotante de selección múltiple */}
      <AnimatePresence>
        {selected.length > 0 && tab === "pending" && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="fixed inset-x-0 z-30 mx-auto max-w-[460px] px-4"
            style={{ bottom: "calc(146px + env(safe-area-inset-bottom))" }}
          >
            <button
              type="button"
              className="btn btn-primary w-full py-3.5 text-[14px] shadow-float"
              onClick={() => setSheet(selected)}
            >
              <Check size={16} aria-hidden="true" />
              Marcar {selected.length} como pagadas ({mxn(selTotal)})
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title="¿A qué cuenta entró el dinero?">
        {sheet && (
          <ReimburseForm
            ids={sheet}
            onDone={() => {
              setSheet(null);
              setSelected([]);
            }}
            reimburse={reimburse}
          />
        )}
      </Sheet>

      <Lightbox src={view} alt="Comprobante de compra" onClose={() => setView(null)} />
    </PageShell>
  );
}

function ReimburseForm({
  ids,
  onDone,
  reimburse,
}: {
  ids: string[];
  onDone: () => void;
  reimburse: (ids: string[], acc: string) => void;
}) {
  const { db } = useStore();
  const [acc, setAcc] = useState(db.accounts.find((a) => a.type === "debit")?.id ?? db.accounts[0]?.id ?? "");
  const total = db.expenses.filter((e) => ids.includes(e.id)).reduce((s, e) => s + e.amount, 0);
  return (
    <div>
      <div className="mt-2 rounded-2xl bg-surface2 p-3.5" style={{ border: "1px solid var(--glass-border)" }}>
        <p className="text-xs text-mute">
          {ids.length} compra{ids.length === 1 ? "" : "s"} seleccionada{ids.length === 1 ? "" : "s"}
        </p>
        <p className="num mt-0.5 text-2xl font-bold text-ink">{mxn(total)}</p>
      </div>
      <label htmlFor="reimb-acc" className="label">
        Cuenta donde recibiste el reembolso
      </label>
      <Select id="reimb-acc" value={acc} onChange={setAcc}>
        {db.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </Select>
      <button
        type="button"
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        disabled={!acc}
        onClick={() => {
          reimburse(ids, acc);
          onDone();
        }}
      >
        Confirmar reembolso
      </button>
    </div>
  );
}
