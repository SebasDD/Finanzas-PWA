"use client";
import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  Banknote,
  BellRing,
  Landmark,
  PiggyBank,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Badge, Card, Empty, PageHeader, PageShell, SectionTitle, Segmented, Select, Sheet } from "@/components/ui";
import { useStore } from "@/lib/store";
import { nextPayday } from "@/lib/finance";
import { INCOME_CATEGORIES, fmtDate, mxn } from "@/lib/format";
import { AccountType } from "@/lib/types";

const TYPE_LABEL: Record<AccountType, string> = { cash: "Efectivo", debit: "Débito", savings: "Ahorro" };
const COLORS = ["#16a34a", "#2563eb", "#0891b2", "#0f766e", "#d97706", "#e11d48"];

function AccountIcon({ type }: { type: AccountType }) {
  if (type === "cash") return <Banknote size={19} aria-hidden="true" />;
  if (type === "debit") return <Landmark size={19} aria-hidden="true" />;
  return <PiggyBank size={19} aria-hidden="true" />;
}

export default function Cuentas() {
  const { db, deleteIncome, deleteRecurring } = useStore();
  const [sheet, setSheet] = useState<"transfer" | "account" | "recurring" | "income" | null>(null);
  const total = db.accounts.reduce((s, a) => s + a.balance, 0);
  const name = (id: string) => db.accounts.find((a) => a.id === id)?.name ?? "—";
  const recent = db.incomes
    .filter((i) => !i.recurringId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  const byType = {
    cash: db.accounts.filter((a) => a.type === "cash").reduce((s, a) => s + a.balance, 0),
    debit: db.accounts.filter((a) => a.type === "debit").reduce((s, a) => s + a.balance, 0),
    savings: db.accounts.filter((a) => a.type === "savings").reduce((s, a) => s + a.balance, 0),
  };

  return (
    <PageShell>
      <PageHeader
        title="Cuentas"
        sub="Liquidez e ingresos"
        right={
          <button
            type="button"
            onClick={() => setSheet("transfer")}
            disabled={db.accounts.length < 2}
            className="btn btn-ghost !rounded-full !px-3.5"
          >
            <ArrowLeftRight size={15} aria-hidden="true" />
            Transferir
          </button>
        }
      />

      {/* Resumen de liquidez */}
      <Card className="!p-5">
        <p className="text-[13px] font-medium text-mute">Total disponible</p>
        <p className="num mt-1 text-[34px] font-extrabold leading-none tracking-tight text-ink">{mxn(total)}</p>
        {db.accounts.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line/60 pt-3.5">
            <div className="min-w-0">
              <p className="text-[11px] text-mute">Efectivo</p>
              <p className="num mt-0.5 truncate text-[13px] font-semibold text-ink">{mxn(byType.cash, 0)}</p>
            </div>
            <div className="min-w-0 border-x border-line/60 px-2">
              <p className="text-[11px] text-mute">Débito</p>
              <p className="num mt-0.5 truncate text-[13px] font-semibold text-ink">{mxn(byType.debit, 0)}</p>
            </div>
            <div className="min-w-0 text-right">
              <p className="text-[11px] text-mute">Ahorro</p>
              <p className="num mt-0.5 truncate text-[13px] font-semibold text-ink">{mxn(byType.savings, 0)}</p>
            </div>
          </div>
        )}
      </Card>

      {/* Cuentas líquidas compactas */}
      <SectionTitle
        right={
          <button
            type="button"
            onClick={() => setSheet("account")}
            className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
          >
            <Plus size={15} aria-hidden="true" />
            Nueva cuenta
          </button>
        }
      >
        Cuentas líquidas
      </SectionTitle>
      <div className="space-y-2.5">
        {db.accounts.length === 0 ? (
          <Card>
            <Empty
              icon={<Landmark size={20} aria-hidden="true" />}
              text="Aún no tienes cuentas. Agrega efectivo, débito o una cuenta de ahorro."
            />
          </Card>
        ) : (
          db.accounts.map((a) => (
            <Card key={a.id} className="flex items-center justify-between gap-3 !px-4 !py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white shadow-sm"
                  style={{
                    background: `linear-gradient(135deg, ${a.color}, ${a.color}cc)`,
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
                  }}
                >
                  <AccountIcon type={a.type} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-semibold text-ink">{a.name}</p>
                    {a.yieldPct ? (
                      <Badge tone="positive" className="!px-2 !py-0">
                        {a.yieldPct}%
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-mute">{TYPE_LABEL[a.type]}</p>
                </div>
              </div>
              <p className="num shrink-0 text-[16px] font-bold text-ink">{mxn(a.balance)}</p>
            </Card>
          ))
        )}
      </div>

      {/* Ingresos fijos */}
      <SectionTitle
        right={
          <button
            type="button"
            onClick={() => setSheet("recurring")}
            className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
          >
            <Plus size={15} aria-hidden="true" />
            Ingreso fijo
          </button>
        }
      >
        Ingresos fijos
      </SectionTitle>
      <Card className="!py-1">
        {db.recurring.length === 0 ? (
          <Empty
            icon={<RefreshCw size={18} aria-hidden="true" />}
            text="Registra tu nómina o ingresos mensuales/quincenales."
          />
        ) : (
          db.recurring.map((r) => (
            <div key={r.id} className="row">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                    r.auto ? "bg-emerald-500/12 text-emerald-500" : "bg-amber-500/14 text-amber-500"
                  }`}
                >
                  {r.auto ? <RefreshCw size={15} aria-hidden="true" /> : <BellRing size={15} aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold leading-snug text-ink">{r.name}</p>
                  <p className="mt-0.5 text-xs leading-snug text-mute">
                    {r.frequency === "monthly" ? `Día ${r.day}` : "Quincenal"} · próx. {fmtDate(nextPayday(r))}
                  </p>
                  <p className="text-[11px] text-mute/80">{name(r.accountId)}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <p className="num text-[14px] font-bold text-emerald-500">{mxn(r.amount, 0)}</p>
                <button
                  type="button"
                  aria-label={`Eliminar ${r.name}`}
                  onClick={() => confirm("¿Eliminar ingreso fijo?") && deleteRecurring(r.id)}
                  className="grid h-11 w-11 -mr-2 place-items-center rounded-xl text-mute transition-colors hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </Card>

      {/* Ingresos momentáneos */}
      <SectionTitle
        right={
          <button
            type="button"
            onClick={() => setSheet("income")}
            className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
          >
            <Plus size={15} aria-hidden="true" />
            Ingreso extra
          </button>
        }
      >
        Ingresos momentáneos
      </SectionTitle>
      <Card className="!py-1">
        {recent.length === 0 ? (
          <Empty
            icon={<ArrowDownLeft size={18} aria-hidden="true" />}
            text="Sin ingresos variables registrados todavía."
          />
        ) : (
          recent.map((i) => (
            <div key={i.id} className="row">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface2 text-emerald-500">
                  <ArrowDownLeft size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold leading-snug text-ink">{i.concept}</p>
                  <p className="mt-0.5 text-xs leading-snug text-mute">
                    {i.category} · {fmtDate(i.date)} · {name(i.accountId)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <p className="num text-[14px] font-bold text-emerald-500">+{mxn(i.amount)}</p>
                <button
                  type="button"
                  aria-label={`Eliminar ${i.concept}`}
                  onClick={() => confirm("¿Eliminar ingreso? Se revertirá el saldo.") && deleteIncome(i.id)}
                  className="grid h-11 w-11 -mr-2 place-items-center rounded-xl text-mute transition-colors hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </Card>

      {/* Transferencias */}
      {db.transfers.length > 0 && (
        <>
          <SectionTitle>Transferencias recientes</SectionTitle>
          <Card className="!py-1">
            {db.transfers.slice(0, 5).map((t) => (
              <div key={t.id} className="row text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-surface2 text-mute">
                    <ArrowLeftRight size={14} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">
                      {name(t.fromId)} → {name(t.toId)}
                    </p>
                    <p className="text-xs text-mute">{fmtDate(t.date)}</p>
                  </div>
                </div>
                <span className="num shrink-0 font-semibold text-ink">{mxn(t.amount)}</span>
              </div>
            ))}
          </Card>
        </>
      )}

      <Sheet open={sheet === "transfer"} onClose={() => setSheet(null)} title="Transferir entre cuentas">
        <TransferForm onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "account"} onClose={() => setSheet(null)} title="Nueva cuenta">
        <AccountForm onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "recurring"} onClose={() => setSheet(null)} title="Ingreso fijo">
        <RecurringForm onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "income"} onClose={() => setSheet(null)} title="Ingreso momentáneo">
        <IncomeForm onDone={() => setSheet(null)} />
      </Sheet>
    </PageShell>
  );
}

function TransferForm({ onDone }: { onDone: () => void }) {
  const { db, transfer } = useStore();
  const [from, setFrom] = useState(db.accounts[0]?.id ?? "");
  const [to, setTo] = useState(db.accounts[1]?.id ?? "");
  const [amt, setAmt] = useState("");
  const n = parseFloat(amt) || 0;
  const opts = db.accounts.map((a) => (
    <option key={a.id} value={a.id}>
      {a.name} ({mxn(a.balance, 0)})
    </option>
  ));
  return (
    <div>
      <label htmlFor="tr-from" className="label">
        Cuenta de origen
      </label>
      <Select id="tr-from" value={from} onChange={setFrom}>
        {opts}
      </Select>
      <label htmlFor="tr-to" className="label">
        Cuenta destino
      </label>
      <Select id="tr-to" value={to} onChange={setTo}>
        {opts}
      </Select>
      <label htmlFor="tr-amt" className="label">
        Monto
      </label>
      <input
        id="tr-amt"
        name="amount"
        autoComplete="off"
        className="input num"
        inputMode="decimal"
        value={amt}
        onChange={(e) => setAmt(e.target.value)}
        placeholder="0.00…"
      />
      {from === to && from && (
        <p className="mt-2 text-xs text-amber-500">Elige dos cuentas diferentes para transferir.</p>
      )}
      <button
        type="button"
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        disabled={n <= 0 || from === to}
        onClick={() => {
          transfer(from, to, n);
          onDone();
        }}
      >
        Confirmar transferencia
      </button>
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
      <label htmlFor="acc-name" className="label">
        Nombre
      </label>
      <input
        id="acc-name"
        name="accountName"
        autoComplete="off"
        className="input"
        placeholder="Ej. BBVA Débito…"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <p className="label">Tipo de cuenta</p>
      <Segmented
        value={type}
        onChange={setType}
        options={[
          { v: "cash", l: "Efectivo" },
          { v: "debit", l: "Débito" },
          { v: "savings", l: "Ahorro" },
        ]}
      />
      <label htmlFor="acc-bal" className="label">
        Saldo inicial
      </label>
      <input
        id="acc-bal"
        name="balance"
        autoComplete="off"
        className="input num"
        inputMode="decimal"
        placeholder="0.00…"
        value={bal}
        onChange={(e) => setBal(e.target.value)}
      />
      {type === "savings" && (
        <>
          <label htmlFor="acc-yp" className="label">
            Rendimiento anual (%)
          </label>
          <input
            id="acc-yp"
            name="yieldPct"
            autoComplete="off"
            className="input num"
            inputMode="decimal"
            placeholder="Ej. 13.0…"
            value={yp}
            onChange={(e) => setYp(e.target.value)}
          />
        </>
      )}
      <p className="label">Color</p>
      <div className="flex flex-wrap gap-2.5">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Color ${c}`}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            className={`h-11 w-11 rounded-full transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              color === c ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""
            }`}
            style={{ background: c }}
          />
        ))}
      </div>
      <button
        type="button"
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        disabled={!name.trim()}
        onClick={() => {
          addAccount({
            name: name.trim(),
            type,
            balance: parseFloat(bal) || 0,
            color,
            yieldPct: parseFloat(yp) || undefined,
          });
          onDone();
        }}
      >
        Guardar cuenta
      </button>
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
      <label htmlFor="rec-name" className="label">
        Nombre
      </label>
      <input
        id="rec-name"
        name="recurringName"
        autoComplete="off"
        className="input"
        placeholder="Ej. Nómina…"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <label htmlFor="rec-amt" className="label">
        Monto
      </label>
      <input
        id="rec-amt"
        name="amount"
        autoComplete="off"
        className="input num"
        inputMode="decimal"
        placeholder="0.00…"
        value={amt}
        onChange={(e) => setAmt(e.target.value)}
      />
      <p className="label">Frecuencia</p>
      <Segmented
        value={freq}
        onChange={setFreq}
        options={[
          { v: "monthly", l: "Mensual" },
          { v: "biweekly", l: "Quincenal" },
        ]}
      />
      {freq === "monthly" && (
        <>
          <label htmlFor="rec-day" className="label">
            Día de cobro
          </label>
          <input
            id="rec-day"
            name="day"
            className="input num"
            type="number"
            inputMode="numeric"
            min={1}
            max={31}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </>
      )}
      <label htmlFor="rec-acc" className="label">
        Cuenta destino
      </label>
      <Select id="rec-acc" value={acc} onChange={setAcc}>
        {db.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </Select>
      <label
        htmlFor="rec-auto"
        className="mt-4 flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-3 text-sm"
        style={{ border: "1px solid var(--glass-border)" }}
      >
        <div>
          <span className="font-medium text-ink">Registrar automáticamente</span>
          <span className="block text-xs text-mute">Apagado funciona solo como recordatorio</span>
        </div>
        <input
          id="rec-auto"
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-blue-500"
          checked={auto}
          onChange={(e) => setAuto(e.target.checked)}
        />
      </label>
      <button
        type="button"
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        disabled={!name.trim() || !(parseFloat(amt) > 0) || !acc}
        onClick={() => {
          addRecurring({
            name: name.trim(),
            amount: parseFloat(amt),
            frequency: freq,
            day: Math.min(31, Math.max(1, parseInt(day) || 1)),
            accountId: acc,
            auto,
          });
          onDone();
        }}
      >
        Guardar ingreso fijo
      </button>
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
      <label htmlFor="inc-concept" className="label">
        Concepto
      </label>
      <input
        id="inc-concept"
        name="concept"
        autoComplete="off"
        className="input"
        placeholder="Ej. Venta de bicicleta…"
        value={concept}
        onChange={(e) => setConcept(e.target.value)}
      />
      <label htmlFor="inc-amt" className="label">
        Monto
      </label>
      <input
        id="inc-amt"
        name="amount"
        autoComplete="off"
        className="input num"
        inputMode="decimal"
        placeholder="0.00…"
        value={amt}
        onChange={(e) => setAmt(e.target.value)}
      />
      <label htmlFor="inc-cat" className="label">
        Categoría
      </label>
      <Select id="inc-cat" value={cat} onChange={setCat}>
        {INCOME_CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
      <label htmlFor="inc-acc" className="label">
        Cuenta destino
      </label>
      <Select id="inc-acc" value={acc} onChange={setAcc}>
        {db.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </Select>
      <label htmlFor="inc-date" className="label">
        Fecha
      </label>
      <input
        id="inc-date"
        name="date"
        type="date"
        className="input num"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <button
        type="button"
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        disabled={!(parseFloat(amt) > 0) || !acc}
        onClick={() => {
          addIncome({
            concept: concept.trim() || cat,
            amount: parseFloat(amt),
            category: cat,
            date,
            accountId: acc,
          });
          onDone();
        }}
      >
        Guardar ingreso
      </button>
    </div>
  );
}
