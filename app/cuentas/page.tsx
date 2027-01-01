"use client";
import { useState } from "react";
import { ArrowLeftRight, BellRing, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Card, Empty, PageHeader, SectionTitle, Segmented, Select, Sheet } from "@/components/ui";
import { useStore } from "@/lib/store";
import { nextPayday } from "@/lib/finance";
import { INCOME_CATEGORIES, fmtDate, mxn } from "@/lib/format";
import { AccountType } from "@/lib/types";

const TYPE_LABEL: Record<AccountType, string> = { cash: "Efectivo", debit: "Débito", savings: "Ahorro / Rendimiento" };
const COLORS = ["#16a34a", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0891b2"];

export default function Cuentas() {
  const { db, deleteIncome, deleteRecurring } = useStore();
  const [sheet, setSheet] = useState<"transfer" | "account" | "recurring" | "income" | null>(null);
  const total = db.accounts.reduce((s, a) => s + a.balance, 0);
  const name = (id: string) => db.accounts.find((a) => a.id === id)?.name ?? "—";
  const recent = db.incomes.filter((i) => !i.recurringId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  return (
    <>
      <PageHeader title="Cuentas" sub="Liquidez" right={<button onClick={() => setSheet("transfer")} className="btn btn-ghost !px-3 !py-2"><ArrowLeftRight size={16} />Transferir</button>} />
      <Card>
        <p className="text-xs text-mute">Total disponible</p>
        <p className="num text-3xl font-bold">{mxn(total)}</p>
      </Card>

      <div className="mt-3 space-y-2">
        {db.accounts.map((a) => (
          <Card key={a.id} className="flex items-center justify-between !p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl text-lg text-white" style={{ background: a.color }}>{a.type === "cash" ? "💵" : a.type === "debit" ? "🏦" : "🐷"}</span>
              <div>
                <p className="font-semibold">{a.name}</p>
                <p className="text-xs text-mute">{TYPE_LABEL[a.type]}{a.yieldPct ? ` · ${a.yieldPct}% anual` : ""}</p>
              </div>
            </div>
            <p className="num text-lg font-bold">{mxn(a.balance)}</p>
          </Card>
        ))}
        <button onClick={() => setSheet("account")} className="btn btn-ghost w-full"><Plus size={16} />Agregar cuenta</button>
      </div>

      <SectionTitle right={<button onClick={() => setSheet("recurring")} className="text-sm text-accent">+ Ingreso fijo</button>}>Ingresos fijos</SectionTitle>
      <Card className="py-1">
        {db.recurring.length === 0 && <Empty text="Sin ingresos fijos" />}
        {db.recurring.map((r) => (
          <div key={r.id} className="row">
            <div>
              <p className="text-sm font-semibold">{r.name}</p>
              <p className="flex items-center gap-1 text-xs text-mute">
                {r.auto ? <RefreshCw size={11} /> : <BellRing size={11} />}
                {r.frequency === "monthly" ? `Día ${r.day} de cada mes` : "Quincenal (15 y fin de mes)"} · próximo {fmtDate(nextPayday(r))} · {name(r.accountId)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p className="num font-semibold text-emerald-500">{mxn(r.amount, 0)}</p>
              <button aria-label="Eliminar" onClick={() => confirm("¿Eliminar ingreso fijo?") && deleteRecurring(r.id)} className="text-mute"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </Card>

      <SectionTitle right={<button onClick={() => setSheet("income")} className="text-sm text-accent">+ Ingreso</button>}>Ingresos momentáneos</SectionTitle>
      <Card className="py-1">
        {recent.length === 0 && <Empty text="Sin ingresos recientes" />}
        {recent.map((i) => (
          <div key={i.id} className="row">
            <div>
              <p className="text-sm font-semibold">{i.concept}</p>
              <p className="text-xs text-mute">{i.category} · {fmtDate(i.date)} · {name(i.accountId)}</p>
            </div>
            <div className="flex items-center gap-3">
              <p className="num font-semibold text-emerald-500">+{mxn(i.amount)}</p>
              <button aria-label="Eliminar" onClick={() => confirm("¿Eliminar ingreso? Se revertirá el saldo.") && deleteIncome(i.id)} className="text-mute"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </Card>

      {db.transfers.length > 0 && (
        <>
          <SectionTitle>Transferencias</SectionTitle>
          <Card className="py-1">
            {db.transfers.slice(0, 5).map((t) => (
              <div key={t.id} className="row text-sm"><span>{name(t.fromId)} → {name(t.toId)}</span><span className="num">{mxn(t.amount)}</span></div>
            ))}
          </Card>
        </>
      )}

      <Sheet open={sheet === "transfer"} onClose={() => setSheet(null)} title="Transferir"><TransferForm onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "account"} onClose={() => setSheet(null)} title="Nueva cuenta"><AccountForm onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "recurring"} onClose={() => setSheet(null)} title="Ingreso fijo"><RecurringForm onDone={() => setSheet(null)} /></Sheet>
      <Sheet open={sheet === "income"} onClose={() => setSheet(null)} title="Ingreso momentáneo"><IncomeForm onDone={() => setSheet(null)} /></Sheet>
    </>
  );
}

function TransferForm({ onDone }: { onDone: () => void }) {
  const { db, transfer } = useStore();
  const [from, setFrom] = useState(db.accounts[0]?.id ?? "");
  const [to, setTo] = useState(db.accounts[1]?.id ?? "");
  const [amt, setAmt] = useState("");
  const n = parseFloat(amt) || 0;
  const opts = db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {mxn(a.balance, 0)}</option>);
  return (
    <div>
      <label className="label">Desde</label><Select value={from} onChange={setFrom}>{opts}</Select>
      <label className="label">Hacia</label><Select value={to} onChange={setTo}>{opts}</Select>
      <label className="label">Monto</label><input className="input" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="0.00" />
      <button className="btn btn-primary mt-5 w-full" disabled={n <= 0 || from === to} onClick={() => { transfer(from, to, n); onDone(); }}>Transferir</button>
    </div>
  );
}

function AccountForm({ onDone }: { onDone: () => void }) {
  const { addAccount } = useStore();
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("debit");
  const [bal, setBal] = useState("");
  const [yp, setYp] = useState("");
  const [color, setColor] = useState(COLORS[1]);
  return (
    <div>
      <label className="label">Nombre</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="label">Tipo</label>
      <Segmented value={type} onChange={setType} options={[{ v: "cash", l: "Efectivo" }, { v: "debit", l: "Débito" }, { v: "savings", l: "Ahorro" }]} />
      <label className="label">Saldo inicial</label><input className="input" inputMode="decimal" value={bal} onChange={(e) => setBal(e.target.value)} />
      {type === "savings" && (<><label className="label">Rendimiento anual %</label><input className="input" inputMode="decimal" value={yp} onChange={(e) => setYp(e.target.value)} /></>)}
      <label className="label">Color</label>
      <div className="flex gap-2">{COLORS.map((c) => <button key={c} onClick={() => setColor(c)} className={`h-9 w-9 rounded-full ${color === c ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`} style={{ background: c }} />)}</div>
      <button className="btn btn-primary mt-5 w-full" disabled={!name.trim()} onClick={() => { addAccount({ name: name.trim(), type, balance: parseFloat(bal) || 0, color, yieldPct: parseFloat(yp) || undefined }); onDone(); }}>Guardar</button>
    </div>
  );
}

function RecurringForm({ onDone }: { onDone: () => void }) {
  const { db, addRecurring } = useStore();
  const [name, setName] = useState("");
  const [amt, setAmt] = useState("");
  const [freq, setFreq] = useState<"monthly" | "biweekly">("monthly");
  const [day, setDay] = useState("1");
  const [acc, setAcc] = useState(db.accounts[0]?.id ?? "");
  const [auto, setAuto] = useState(true);
  return (
    <div>
      <label className="label">Nombre</label><input className="input" placeholder="Nómina" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="label">Monto</label><input className="input" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />
      <label className="label">Frecuencia</label>
      <Segmented value={freq} onChange={setFreq} options={[{ v: "monthly", l: "Mensual" }, { v: "biweekly", l: "Quincenal" }]} />
      {freq === "monthly" && (<><label className="label">Día de cobro</label><input className="input" type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} /></>)}
      <label className="label">Cuenta destino</label><Select value={acc} onChange={setAcc}>{db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
      <label className="mt-4 flex items-center justify-between rounded-2xl bg-surface2 px-4 py-3 text-sm">
        <span>Registrar automáticamente<br /><span className="text-xs text-mute">Apagado = sólo recordatorio</span></span>
        <input type="checkbox" className="h-6 w-6 accent-indigo-500" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
      </label>
      <button className="btn btn-primary mt-5 w-full" disabled={!name.trim() || !(parseFloat(amt) > 0) || !acc} onClick={() => { addRecurring({ name: name.trim(), amount: parseFloat(amt), frequency: freq, day: Math.min(31, Math.max(1, parseInt(day) || 1)), accountId: acc, auto }); onDone(); }}>Guardar</button>
    </div>
  );
}

function IncomeForm({ onDone }: { onDone: () => void }) {
  const { db, addIncome } = useStore();
  const [concept, setConcept] = useState("");
  const [amt, setAmt] = useState("");
  const [cat, setCat] = useState("Extra");
  const [acc, setAcc] = useState(db.accounts[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  return (
    <div>
      <label className="label">Concepto</label><input className="input" value={concept} onChange={(e) => setConcept(e.target.value)} />
      <label className="label">Monto</label><input className="input" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />
      <label className="label">Categoría</label><Select value={cat} onChange={setCat}>{INCOME_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
      <label className="label">Cuenta</label><Select value={acc} onChange={setAcc}>{db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
      <label className="label">Fecha</label><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
      <button className="btn btn-primary mt-5 w-full" disabled={!(parseFloat(amt) > 0) || !acc} onClick={() => { addIncome({ concept: concept.trim() || cat, amount: parseFloat(amt), category: cat, date, accountId: acc }); onDone(); }}>Guardar</button>
    </div>
  );
}
