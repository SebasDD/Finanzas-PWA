"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Camera, Check, FileText, ImageIcon, Trash2 } from "lucide-react";
import { Card, Empty, PageHeader, Segmented, SectionTitle, Select, Sheet } from "@/components/ui";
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
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const onFile = async (f?: File) => {
    if (!f || !targetId.current) return;
    attachReceipt(targetId.current, await compressImage(f));
  };

  return (
    <>
      <PageHeader title="Papás" sub="Por cobrar" right={<Link href="/exportar?s=papas" className="btn btn-ghost !px-3 !py-2"><FileText size={16} />Exportar</Link>} />
      <div className="rounded-[2rem] bg-gradient-to-br from-sky-500 to-indigo-600 p-6 text-white shadow-xl">
        <p className="text-sm opacity-80">Total pendiente de reembolso</p>
        <p className="num mt-1 text-4xl font-bold">{mxn(total)}</p>
        <p className="mt-2 text-xs opacity-80">{pending.length} compra{pending.length === 1 ? "" : "s"} · ya incluidas en la deuda de tus tarjetas, fuera de tus gastos personales</p>
        {pending.length > 0 && <button className="btn mt-4 w-full bg-white/20 text-white" onClick={() => setSheet(pending.map((e) => e.id))}><Check size={16} />Marcar todo como reembolsado</button>}
      </div>

      <ParentLink />
      <div className="mt-4"><Segmented value={tab} onChange={setTab} options={[{ v: "pending", l: `Pendientes (${pending.length})` }, { v: "paid", l: `Reembolsadas (${paid.length})` }]} /></div>

      <SectionTitle>{tab === "pending" ? "Compras por cobrar" : "Historial"}</SectionTitle>
      <Card className="py-1">
        {list.length === 0 && <Empty text="Nada por aquí. Registra una compra con el botón + → Papás." />}
        {list.map((e) => (
          <div key={e.id} className="row !items-start">
            <div className="flex gap-3">
              {tab === "pending" && (
                <input type="checkbox" aria-label="Seleccionar" className="mt-1 h-5 w-5 accent-indigo-500" checked={selected.includes(e.id)} onChange={() => toggle(e.id)} />
              )}
              <div>
                <p className="text-sm font-semibold">{e.concept}</p>
                <p className="text-xs text-mute">{fmtDate(e.date)} · {cardOf(e.cardId)?.bank} ••{cardOf(e.cardId)?.last4}{e.reimbursed && ` · pagado ${fmtDate(e.reimbursedAt!)}`}</p>
                <div className="mt-2 flex gap-2">
                  {e.receipt ? (
                    <>
                      <button onClick={() => setView(e.receipt!)} className="flex items-center gap-1 rounded-lg bg-surface2 px-2 py-1 text-xs"><ImageIcon size={12} />Ver ticket</button>
                      <button onClick={() => attachReceipt(e.id, undefined)} className="text-xs text-mute underline">Quitar</button>
                    </>
                  ) : (
                    <button onClick={() => { targetId.current = e.id; fileRef.current?.click(); }} className="flex items-center gap-1 rounded-lg bg-surface2 px-2 py-1 text-xs text-accent"><Camera size={12} />Adjuntar ticket</button>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <p className="num font-semibold">{mxn(e.amount)}</p>
              {tab === "pending" && <button aria-label="Eliminar" className="text-mute" onClick={() => confirm("¿Eliminar compra?") && deleteExpense(e.id)}><Trash2 size={14} /></button>}
            </div>
          </div>
        ))}
      </Card>

      {/* Sin atributo capture: iOS ofrece "Tomar foto" o "Fototeca" */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />

      {selected.length > 0 && tab === "pending" && (
        <div className="fixed inset-x-4 z-30 mx-auto max-w-xl" style={{ bottom: "calc(140px + env(safe-area-inset-bottom))" }}>
          <button className="btn btn-primary w-full py-4 shadow-xl" onClick={() => setSheet(selected)}>Marcar {selected.length} como reembolsadas · {mxn(selTotal)}</button>
        </div>
      )}

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title="¿A qué cuenta entró el dinero?">
        {sheet && <ReimburseForm ids={sheet} onDone={() => { setSheet(null); setSelected([]); reimburseDone(); }} reimburse={reimburse} />}
      </Sheet>
      {view && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/85 p-4" onClick={() => setView(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={view} alt="Ticket" className="max-h-full max-w-full rounded-xl" />
        </div>
      )}
    </>
  );
  function reimburseDone() {}
}

function ReimburseForm({ ids, onDone, reimburse }: { ids: string[]; onDone: () => void; reimburse: (ids: string[], acc: string) => void }) {
  const { db } = useStore();
  const [acc, setAcc] = useState(db.accounts.find((a) => a.type === "debit")?.id ?? db.accounts[0]?.id ?? "");
  const total = db.expenses.filter((e) => ids.includes(e.id)).reduce((s, e) => s + e.amount, 0);
  return (
    <div>
      <p className="mt-2 text-sm text-mute">{ids.length} compra(s) por <b className="num text-ink">{mxn(total)}</b></p>
      <label className="label">Cuenta</label>
      <Select value={acc} onChange={setAcc}>{db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
      <button className="btn btn-primary mt-5 w-full" disabled={!acc} onClick={() => { reimburse(ids, acc); onDone(); }}>Confirmar reembolso</button>
    </div>
  );
}
