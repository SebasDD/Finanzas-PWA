"use client";
import { useState } from "react";
import { Plus, Receipt, TrendingUp, CalendarClock, Heart } from "lucide-react";
import { Sheet, Select } from "./ui";
import { useStore } from "@/lib/store";
import { CATEGORIES, INCOME_CATEGORIES, MSI_OPTIONS, iso, mxn } from "@/lib/format";

type Kind = "gasto" | "ingreso" | "msi" | "papas";
const KINDS: { k: Kind; l: string; Icon: typeof Plus }[] = [
  { k: "gasto", l: "Gasto", Icon: Receipt },
  { k: "ingreso", l: "Ingreso", Icon: TrendingUp },
  { k: "msi", l: "MSI", Icon: CalendarClock },
  { k: "papas", l: "Papás", Icon: Heart },
];

export function AddFab() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        aria-label="Agregar movimiento"
        onClick={() => setOpen(true)}
        className="fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-accent text-white shadow-xl shadow-accent/30 transition active:scale-90"
        style={{ bottom: "calc(76px + env(safe-area-inset-bottom))" }}
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Nuevo movimiento">
        <AddForm onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function AddForm({ onDone }: { onDone: () => void }) {
  const { db, addExpense, addIncome } = useStore();
  const isParent = db.profile?.role === "parent";
  const kinds = isParent ? KINDS.filter((k) => k.k !== "papas") : KINDS;
  const [kind, setKind] = useState<Kind>("gasto");
  const [amount, setAmount] = useState("");
  const [concept, setConcept] = useState("");
  const [category, setCategory] = useState("Comida");
  const [incCat, setIncCat] = useState("Extra");
  const [date, setDate] = useState(iso(new Date()));
  const [source, setSource] = useState(db.accounts[0] ? `a:${db.accounts[0].id}` : "");
  const [cardId, setCardId] = useState(db.cards[0]?.id ?? "");
  const [months, setMonths] = useState(6);

  const amt = parseFloat(amount.replace(",", ".")) || 0;
  const needsCard = kind === "msi" || kind === "papas";
  const valid = amt > 0 && (!needsCard || !!cardId) && (kind !== "gasto" || !!source) && (kind !== "ingreso" || !!source.startsWith("a:"));

  const save = () => {
    if (!valid) return;
    const name = concept.trim() || (kind === "ingreso" ? incCat : category);
    if (kind === "ingreso") {
      addIncome({ concept: name, amount: amt, category: incCat, date, accountId: source.slice(2) });
    } else if (kind === "gasto") {
      const isCard = source.startsWith("c:");
      addExpense({ concept: name, amount: amt, category, date, ...(isCard ? { cardId: source.slice(2) } : { accountId: source.slice(2) }) });
    } else if (kind === "msi") {
      addExpense({ concept: name, amount: amt, category, date, cardId, msiMonths: months });
    } else {
      addExpense({ concept: name, amount: amt, category, date, cardId, forParents: true });
    }
    onDone();
  };

  return (
    <div>
      <div className={`mt-3 grid gap-2 ${kinds.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
        {kinds.map(({ k, l, Icon }) => (
          <button key={k} onClick={() => setKind(k)} className={`flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-semibold transition active:scale-95 ${kind === k ? "bg-accent text-white" : "bg-surface2 text-mute"}`}>
            <Icon size={20} />
            {l}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-baseline justify-center gap-1">
        <span className="text-3xl font-semibold text-mute">$</span>
        <input autoFocus inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="num w-48 bg-transparent text-center text-5xl font-bold outline-none placeholder:text-line" />
      </div>
      {kind === "msi" && amt > 0 && <p className="text-center text-sm text-mute">{months} pagos de <b className="num text-ink">{mxn(amt / months)}</b></p>}
      {kind === "papas" && <p className="mt-1 text-center text-xs text-mute">Suma a la deuda de tu tarjeta, pero no a tus gastos personales.</p>}

      {db.accounts.length === 0 && (kind === "gasto" || kind === "ingreso") && <p className="mt-3 rounded-xl bg-amber-500/15 p-3 text-xs text-amber-500">Primero crea una cuenta en la pestaña Cuentas.</p>}
      <label className="label">Concepto</label>
      <input className="input" placeholder={kind === "ingreso" ? "Ej. Venta de laptop" : "Ej. Súper"} value={concept} onChange={(e) => setConcept(e.target.value)} />

      {kind === "ingreso" ? (
        <>
          <label className="label">Categoría</label>
          <Select value={incCat} onChange={setIncCat}>{INCOME_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
          <label className="label">Cuenta destino</label>
          <Select value={source} onChange={setSource}>{db.accounts.map((a) => <option key={a.id} value={`a:${a.id}`}>{a.name}</option>)}</Select>
        </>
      ) : (
        <>
          <label className="label">Categoría</label>
          <Select value={category} onChange={setCategory}>{Object.entries(CATEGORIES).map(([c, e]) => <option key={c} value={c}>{e} {c}</option>)}</Select>
          {kind === "gasto" ? (
            <>
              <label className="label">Pagar con</label>
              <Select value={source} onChange={setSource}>
                <optgroup label="Cuentas">{db.accounts.map((a) => <option key={a.id} value={`a:${a.id}`}>{a.name}</option>)}</optgroup>
                <optgroup label="Tarjetas">{db.cards.map((c) => <option key={c.id} value={`c:${c.id}`}>{c.bank} {c.name} ••{c.last4}</option>)}</optgroup>
              </Select>
            </>
          ) : (
            <>
              <label className="label">Tarjeta</label>
              {db.cards.length ? <Select value={cardId} onChange={setCardId}>{db.cards.map((c) => <option key={c.id} value={c.id}>{c.bank} {c.name} ••{c.last4}</option>)}</Select> : <p className="text-sm text-rose-500">Primero agrega una tarjeta.</p>}
            </>
          )}
        </>
      )}

      {kind === "msi" && (
        <>
          <label className="label">Meses sin intereses</label>
          <div className="flex flex-wrap gap-2">
            {MSI_OPTIONS.map((m) => (
              <button key={m} onClick={() => setMonths(m)} className={`rounded-full px-4 py-2 text-sm font-semibold ${months === m ? "bg-accent text-white" : "bg-surface2 text-mute"}`}>{m}</button>
            ))}
          </div>
        </>
      )}

      <label className="label">{kind === "msi" ? "Fecha de inicio" : "Fecha"}</label>
      <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />

      <button disabled={!valid} onClick={save} className="btn btn-primary mt-5 w-full py-4 text-base">Guardar</button>
    </div>
  );
}
