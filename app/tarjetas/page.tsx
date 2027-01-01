"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bar as Progress, Card, Empty, PageHeader, SectionTitle, Select, Sheet } from "@/components/ui";
import { CreditCardView } from "@/components/CreditCardView";
import { useStore } from "@/lib/store";
import { cardStatus, msiInfo, msiProjection } from "@/lib/finance";
import { CARD_COLORS, fmtDate, monthLabel, mxn } from "@/lib/format";

export default function Tarjetas() {
  const { db, deleteCard, deleteExpense } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"card" | "pay" | null>(null);
  const card = db.cards.find((c) => c.id === (sel ?? db.cards[0]?.id));
  const st = card ? cardStatus(db, card) : null;
  const msi = db.expenses.filter((e) => e.msiMonths && (!card || e.cardId === card.id)).filter((e) => !msiInfo(e).done).sort((a, b) => b.date.localeCompare(a.date));
  const proj = msiProjection(db, 12);
  const projData = proj.map((p) => ({ ...p, mes: monthLabel(p.key) }));
  const recent = card ? db.expenses.filter((e) => e.cardId === card.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8) : [];

  return (
    <>
      <PageHeader title="Tarjetas" sub="Crédito y MSI" right={<button onClick={() => setSheet("card")} className="btn btn-ghost !px-3 !py-2"><Plus size={16} />Tarjeta</button>} />

      {db.cards.length === 0 && <Empty text="Agrega tu primera tarjeta" />}
      <div className="space-y-3">
        {db.cards.map((c) => <CreditCardView key={c.id} card={c} st={cardStatus(db, c)} selected={c.id === card?.id} onClick={() => setSel(c.id)} />)}
      </div>

      {card && st && (
        <>
          <SectionTitle>{card.bank} {card.name}</SectionTitle>
          <Card>
            <div className="grid grid-cols-2 gap-y-3 text-sm">
              <Info l="Límite" v={mxn(card.limit, 0)} />
              <Info l="Saldo utilizado" v={mxn(st.used)} />
              <Info l="Disponible" v={mxn(st.available)} />
              <Info l="Monto al corte" v={mxn(st.statement)} />
              <Info l="Próximo corte" v={fmtDate(st.nextCut)} />
              <Info l="Fecha límite" v={`${fmtDate(st.due)}${st.overdue ? " ⚠️ vencido" : ""}`} />
            </div>
            <div className="mt-4 flex gap-2">
              <button className="btn btn-primary flex-1" onClick={() => setSheet("pay")}>Pagar tarjeta</button>
              <button aria-label="Eliminar" className="btn btn-ghost" onClick={() => { if (confirm("¿Eliminar tarjeta y sus cargos?")) { deleteCard(card.id); setSel(null); } }}><Trash2 size={16} /></button>
            </div>
          </Card>

          <SectionTitle>Compras a MSI</SectionTitle>
          <div className="space-y-2">
            {msi.length === 0 && <Card><Empty text="Sin MSI activos en esta tarjeta" /></Card>}
            {msi.map((e) => {
              const m = msiInfo(e);
              return (
                <Card key={e.id} className="!p-4">
                  <div className="flex items-start justify-between">
                    <div><p className="font-semibold">{e.concept}{e.forParents && " 💙"}</p><p className="text-xs text-mute">Total {mxn(e.amount, 0)} · desde {fmtDate(e.date)}</p></div>
                    <p className="num text-right font-bold">{mxn(m.monthly)}<span className="block text-[10px] font-normal text-mute">al mes</span></p>
                  </div>
                  <div className="mt-3"><Progress value={m.paid / m.months} /></div>
                  <div className="mt-2 flex justify-between text-xs text-mute">
                    <span>Mes {m.current} de {m.months}</span>
                    <span className="num">Restante {mxn(m.remaining)}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <SectionTitle>Proyección de mensualidades MSI</SectionTitle>
      <Card>
        <p className="text-xs text-mute">Todas las tarjetas · próximos 12 meses</p>
        <div className="mt-2 h-44">
          <ResponsiveContainer>
            <BarChart data={projData}>
              <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fill: "rgb(var(--mute))", fontSize: 10 }} interval={0} />
              <YAxis hide />
              <Tooltip cursor={{ fill: "rgb(var(--surface2))" }} formatter={(v) => mxn(Number(v), 0)} contentStyle={{ background: "rgb(var(--surface))", border: "1px solid rgb(var(--line))", borderRadius: 12 }} />
              <Bar dataKey="total" name="MSI" fill="rgb(129 140 248)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2">
          {proj.slice(0, 6).map((p) => (
            <div key={p.key} className="row text-sm"><span className="capitalize">{monthLabel(p.key, true)}</span><span className="num font-semibold">{mxn(p.total)}</span></div>
          ))}
        </div>
      </Card>

      {card && (
        <>
          <SectionTitle>Últimos cargos</SectionTitle>
          <Card className="py-1">
            {recent.map((e) => (
              <div key={e.id} className="row">
                <div><p className="text-sm font-semibold">{e.concept}{e.forParents && " 💙"}{e.msiMonths && <span className="ml-1 rounded bg-surface2 px-1.5 text-[10px] text-mute">{e.msiMonths} MSI</span>}</p><p className="text-xs text-mute">{fmtDate(e.date)} · {e.category}</p></div>
                <div className="flex items-center gap-3"><p className="num text-sm font-semibold">{mxn(e.amount)}</p><button aria-label="Eliminar" className="text-mute" onClick={() => confirm("¿Eliminar cargo?") && deleteExpense(e.id)}><Trash2 size={14} /></button></div>
              </div>
            ))}
          </Card>
        </>
      )}

      <Sheet open={sheet === "card"} onClose={() => setSheet(null)} title="Nueva tarjeta"><CardForm onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "pay" && !!card} onClose={() => setSheet(null)} title="Pagar tarjeta">{card && st && <PayForm cardId={card.id} suggested={st.statement} onDone={() => setSheet(null)} />}</Sheet>
    </>
  );
}

const Info = ({ l, v }: { l: string; v: string }) => (<div><p className="text-xs text-mute">{l}</p><p className="num font-semibold">{v}</p></div>);

function CardForm({ onDone }: { onDone: () => void }) {
  const { addCard } = useStore();
  const [f, setF] = useState({ bank: "", name: "", last4: "", limit: "", cut: "15", due: "5", color: CARD_COLORS[0] });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const ok = f.bank && f.name && /^\d{4}$/.test(f.last4) && parseFloat(f.limit) > 0;
  return (
    <div>
      <label className="label">Banco</label><input className="input" value={f.bank} onChange={set("bank")} placeholder="BBVA" />
      <label className="label">Nombre de la tarjeta</label><input className="input" value={f.name} onChange={set("name")} placeholder="Azul" />
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Últimos 4 dígitos</label><input className="input" inputMode="numeric" maxLength={4} value={f.last4} onChange={set("last4")} /></div>
        <div><label className="label">Límite</label><input className="input" inputMode="decimal" value={f.limit} onChange={set("limit")} /></div>
        <div><label className="label">Día de corte</label><input className="input" type="number" min={1} max={31} value={f.cut} onChange={set("cut")} /></div>
        <div><label className="label">Día límite de pago</label><input className="input" type="number" min={1} max={31} value={f.due} onChange={set("due")} /></div>
      </div>
      <label className="label">Color</label>
      <div className="flex flex-wrap items-center gap-2">
        {CARD_COLORS.map((c) => <button key={c} onClick={() => setF({ ...f, color: c })} className={`h-9 w-9 rounded-full ${f.color === c ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`} style={{ background: c }} />)}
        <input type="color" value={f.color} onChange={set("color")} className="h-9 w-9 rounded-full bg-transparent" aria-label="Color personalizado" />
      </div>
      <button disabled={!ok} className="btn btn-primary mt-5 w-full" onClick={() => { addCard({ bank: f.bank, name: f.name, last4: f.last4, limit: parseFloat(f.limit), cutDay: Math.min(31, Math.max(1, +f.cut || 1)), dueDay: Math.min(31, Math.max(1, +f.due || 1)), color: f.color }); onDone(); }}>Guardar</button>
    </div>
  );
}

function PayForm({ cardId, suggested, onDone }: { cardId: string; suggested: number; onDone: () => void }) {
  const { db, payCard } = useStore();
  const [acc, setAcc] = useState(db.accounts.find((a) => a.type !== "savings")?.id ?? db.accounts[0]?.id ?? "");
  const [amt, setAmt] = useState(suggested ? suggested.toFixed(2) : "");
  return (
    <div>
      <label className="label">Monto</label><input className="input" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />
      <label className="label">Pagar desde</label><Select value={acc} onChange={setAcc}>{db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {mxn(a.balance, 0)}</option>)}</Select>
      <button className="btn btn-primary mt-5 w-full" disabled={!(parseFloat(amt) > 0) || !acc} onClick={() => { payCard(cardId, acc, parseFloat(amt)); onDone(); }}>Pagar</button>
    </div>
  );
}
