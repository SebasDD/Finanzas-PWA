"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Heart, Plus, Receipt, TrendingUp } from "lucide-react";
import { Select, Sheet } from "./ui";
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
      <div
        className="pointer-events-none fixed inset-x-0 z-40 mx-auto flex max-w-[460px] justify-end px-4"
        style={{ bottom: "calc(78px + env(safe-area-inset-bottom))" }}
      >
        <motion.button
          type="button"
          aria-label="Registrar movimiento"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 420, damping: 24 }}
          className="pointer-events-auto grid h-14 w-14 place-items-center rounded-full bg-accent text-white shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          style={{
            boxShadow:
              "0 10px 26px -6px rgb(var(--accent) / 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.28)",
          }}
        >
          <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ type: "spring", stiffness: 360, damping: 24 }}>
            <Plus size={26} strokeWidth={2.4} aria-hidden="true" />
          </motion.span>
        </motion.button>
      </div>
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
  const [source, setSource] = useState(
    db.accounts[0] ? `a:${db.accounts[0].id}` : db.cards[0] ? `c:${db.cards[0].id}` : ""
  );
  const [parentSource, setParentSource] = useState(
    db.cards[0] ? `c:${db.cards[0].id}` : db.accounts[0] ? `a:${db.accounts[0].id}` : ""
  );
  const [cardId, setCardId] = useState(db.cards[0]?.id ?? "");
  const [months, setMonths] = useState(6);
  const [toggleParents, setToggleParents] = useState(false);

  const amt = parseFloat(amount.replace(",", ".")) || 0;
  const valid =
    amt > 0 &&
    (kind !== "msi" || !!cardId) &&
    (kind !== "papas" || !!parentSource) &&
    (kind !== "gasto" || !!source) &&
    (kind !== "ingreso" || source.startsWith("a:"));

  const cardLabel = (c: { bank: string; name: string; last4: string }) =>
    `${c.name.toLowerCase().startsWith(c.bank.toLowerCase()) ? c.name : `${c.bank} ${c.name}`} ••${c.last4}`;

  const save = () => {
    if (!valid) return;
    const name = concept.trim() || (kind === "ingreso" ? incCat : category);
    if (kind === "ingreso") {
      addIncome({ concept: name, amount: amt, category: incCat, date, accountId: source.slice(2) });
    } else if (kind === "gasto") {
      const isCard = source.startsWith("c:");
      addExpense({
        concept: name,
        amount: amt,
        category,
        date,
        forParents: !isParent && toggleParents,
        ...(isCard ? { cardId: source.slice(2) } : { accountId: source.slice(2) }),
      });
    } else if (kind === "msi") {
      addExpense({
        concept: name,
        amount: amt,
        category,
        date,
        cardId,
        msiMonths: months,
        forParents: !isParent && toggleParents,
      });
    } else {
      const isCard = parentSource.startsWith("c:");
      addExpense({
        concept: name,
        amount: amt,
        category,
        date,
        forParents: true,
        ...(isCard ? { cardId: parentSource.slice(2) } : { accountId: parentSource.slice(2) }),
      });
    }
    onDone();
  };

  return (
    <div>
      {/* Selector rápido de tipo */}
      <div
        className={`mt-2 grid gap-1.5 rounded-2xl bg-surface2 p-1.5 ${kinds.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}
        style={{ border: "1px solid var(--glass-border)" }}
        role="tablist"
        aria-label="Tipo de movimiento"
      >
        {kinds.map(({ k, l, Icon }) => {
          const active = kind === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKind(k)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[12px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                active ? "text-white" : "text-mute hover:text-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="add-kind-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-accent"
                  style={{
                    boxShadow: "0 4px 12px -4px rgb(var(--accent) / 0.5), inset 0 1px 0 rgba(255,255,255,0.22)",
                  }}
                  aria-hidden="true"
                />
              )}
              <Icon size={18} className="relative z-10" aria-hidden="true" />
              <span className="relative z-10">{l}</span>
            </button>
          );
        })}
      </div>

      {/* Entrada grande de monto */}
      <div
        className="mt-5 flex flex-col items-center rounded-3xl bg-surface2/60 px-4 py-4 transition-shadow focus-within:ring-2 focus-within:ring-accent/50"
        style={{ border: "1px solid var(--glass-border)" }}
      >
        <label htmlFor="fab-amount" className="text-[11px] font-medium text-mute">
          Monto en MXN
        </label>
        <div className="mt-1 flex items-baseline justify-center gap-1">
          <span className="text-2xl font-bold text-mute" aria-hidden="true">
            $
          </span>
          <input
            id="fab-amount"
            name="amount"
            autoComplete="off"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="num w-44 bg-transparent text-center text-[42px] font-extrabold leading-none text-ink placeholder:text-mute/35 focus:outline-none"
          />
        </div>
        {kind === "msi" && amt > 0 && (
          <p className="mt-2 rounded-full bg-accent/12 px-3 py-1 text-xs font-medium text-accent">
            {months} mensualidades de <strong className="num font-bold">{mxn(amt / months)}</strong>
          </p>
        )}
        {kind === "papas" && (
          <p className="mt-2 text-center text-xs text-mute">
            Aparecerá en tu pestaña Papás y en la cuenta vinculada de tu papá, fuera de tus gastos personales.
          </p>
        )}
      </div>

      {db.accounts.length === 0 && kind === "ingreso" && (
        <p className="mt-3 rounded-2xl border border-amber-500/25 bg-amber-500/12 px-3.5 py-2.5 text-xs font-medium text-amber-500">
          Primero crea una cuenta en la pestaña Cuentas.
        </p>
      )}

      <label htmlFor="fab-concept" className="label">
        Concepto
      </label>
      <input
        id="fab-concept"
        name="concept"
        autoComplete="off"
        className="input"
        placeholder={kind === "ingreso" ? "Ej. Venta de laptop…" : "Ej. Súper o medicamentos…"}
        value={concept}
        onChange={(e) => setConcept(e.target.value)}
      />

      {kind === "ingreso" ? (
        <>
          <label htmlFor="fab-inccat" className="label">
            Categoría
          </label>
          <Select id="fab-inccat" value={incCat} onChange={setIncCat}>
            {INCOME_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <label htmlFor="fab-incacc" className="label">
            Cuenta destino
          </label>
          <Select id="fab-incacc" value={source} onChange={setSource}>
            {db.accounts.map((a) => (
              <option key={a.id} value={`a:${a.id}`}>
                {a.name}
              </option>
            ))}
          </Select>
        </>
      ) : (
        <>
          <label htmlFor="fab-cat" className="label">
            Categoría
          </label>
          <Select id="fab-cat" value={category} onChange={setCategory}>
            {Object.keys(CATEGORIES).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          {kind === "gasto" && (
            <>
              <label htmlFor="fab-src" className="label">
                Pagar con
              </label>
              {db.accounts.length + db.cards.length > 0 ? (
                <Select id="fab-src" value={source} onChange={setSource}>
                  {db.accounts.length > 0 && (
                    <optgroup label="Cuentas">
                      {db.accounts.map((a) => (
                        <option key={a.id} value={`a:${a.id}`}>
                          {a.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {db.cards.length > 0 && (
                    <optgroup label="Tarjetas">
                      {db.cards.map((c) => (
                        <option key={c.id} value={`c:${c.id}`}>
                          {cardLabel(c)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </Select>
              ) : (
                <p className="rounded-2xl border border-amber-500/25 bg-amber-500/12 px-3.5 py-2.5 text-xs font-medium text-amber-500">
                  Primero crea una cuenta o una tarjeta.
                </p>
              )}
              {!isParent && (
                <label
                  htmlFor="fab-forparents"
                  className="mt-3.5 flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-3 text-sm"
                  style={{ border: "1px solid var(--glass-border)" }}
                >
                  <div>
                    <span className="font-medium text-ink">Compra para mis papás</span>
                    <span className="block text-xs text-mute">Por cobrar — excluida de gastos propios</span>
                  </div>
                  <input
                    id="fab-forparents"
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-blue-500"
                    checked={toggleParents}
                    onChange={(e) => setToggleParents(e.target.checked)}
                  />
                </label>
              )}
            </>
          )}

          {kind === "papas" && (
            <>
              <label htmlFor="fab-psrc" className="label">
                Pagado con
              </label>
              {db.cards.length + db.accounts.length > 0 ? (
                <Select id="fab-psrc" value={parentSource} onChange={setParentSource}>
                  {db.cards.length > 0 && (
                    <optgroup label="Tarjetas de crédito">
                      {db.cards.map((c) => (
                        <option key={c.id} value={`c:${c.id}`}>
                          {cardLabel(c)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {db.accounts.length > 0 && (
                    <optgroup label="Cuentas">
                      {db.accounts.map((a) => (
                        <option key={a.id} value={`a:${a.id}`}>
                          {a.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </Select>
              ) : (
                <p className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-500">
                  Primero agrega una tarjeta o una cuenta.
                </p>
              )}
            </>
          )}

          {kind === "msi" && (
            <>
              <label htmlFor="fab-card" className="label">
                Tarjeta de crédito
              </label>
              {db.cards.length ? (
                <Select id="fab-card" value={cardId} onChange={setCardId}>
                  {db.cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {cardLabel(c)}
                    </option>
                  ))}
                </Select>
              ) : (
                <p className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-500">
                  Primero agrega una tarjeta en la pestaña Tarjetas.
                </p>
              )}
              <p className="label">Meses sin intereses</p>
              <div className="grid grid-cols-7 gap-1.5">
                {MSI_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={months === m}
                    onClick={() => setMonths(m)}
                    className={`num min-h-[44px] rounded-xl text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                      months === m ? "bg-accent text-white" : "bg-surface2 text-mute hover:text-ink"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {!isParent && (
                <label
                  htmlFor="fab-msi-parents"
                  className="mt-3.5 flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-3 text-sm"
                  style={{ border: "1px solid var(--glass-border)" }}
                >
                  <div>
                    <span className="font-medium text-ink">Compra para mis papás</span>
                    <span className="block text-xs text-mute">Por cobrar — aparece en tu pestaña Papás</span>
                  </div>
                  <input
                    id="fab-msi-parents"
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-blue-500"
                    checked={toggleParents}
                    onChange={(e) => setToggleParents(e.target.checked)}
                  />
                </label>
              )}
            </>
          )}
        </>
      )}

      <label htmlFor="fab-date" className="label">
        {kind === "msi" ? "Fecha de inicio" : "Fecha"}
      </label>
      <input
        id="fab-date"
        name="date"
        type="date"
        className="input num"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />

      <button type="button" disabled={!valid} onClick={save} className="btn btn-primary mt-5 w-full py-3.5 text-[15px]">
        Guardar movimiento
      </button>
    </div>
  );
}
