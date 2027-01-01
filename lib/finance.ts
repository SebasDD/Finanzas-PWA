import { Card, DB, Expense, Investment, RecurringIncome } from "./types";
import { addDays, addMonths, daysInMonth, diffDays, iso, parse, today, ym } from "./format";

/* ---------- MSI ---------- */
export const monthlyAmount = (e: Expense) => (e.msiMonths ? e.amount / e.msiMonths : e.amount);

/** Fechas de cargo: compra normal = 1; MSI = una por mensualidad */
export const installmentDates = (e: Expense): Date[] =>
  Array.from({ length: e.msiMonths ?? 1 }, (_, k) => addMonths(parse(e.date), k));

export const billedCount = (e: Expense, asOf: Date) => installmentDates(e).filter((d) => d <= asOf).length;
export const billedAmount = (e: Expense, asOf: Date) => monthlyAmount(e) * billedCount(e, asOf);

export const msiInfo = (e: Expense, asOf = today()) => {
  const months = e.msiMonths ?? 1;
  const paid = Math.min(months, billedCount(e, asOf));
  const monthly = monthlyAmount(e);
  return { months, paid, monthly, remaining: e.amount - monthly * paid, current: Math.max(1, paid), done: paid >= months };
};

export function msiProjection(db: DB, count = 12, from = today()) {
  const msi = db.expenses.filter((e) => e.msiMonths);
  return Array.from({ length: count }, (_, i) => {
    const key = ym(addMonths(from, i));
    const items = msi
      .map((e) => ({ e, hit: installmentDates(e).some((d) => ym(d) === key) }))
      .filter((x) => x.hit)
      .map((x) => x.e);
    return { key, total: items.reduce((s, e) => s + monthlyAmount(e), 0), items };
  });
}

/* ---------- Tarjetas ---------- */
const clampDay = (y: number, m: number, d: number) => {
  const base = new Date(y, m, 1, 12);
  return new Date(base.getFullYear(), base.getMonth(), Math.min(d, daysInMonth(base.getFullYear(), base.getMonth())), 12);
};

export const lastCut = (c: Card, t = today()) => {
  let d = clampDay(t.getFullYear(), t.getMonth(), c.cutDay);
  if (d > t) d = clampDay(t.getFullYear(), t.getMonth() - 1, c.cutDay);
  return d;
};
export const nextCut = (c: Card, t = today()) => {
  const l = lastCut(c, t);
  return clampDay(l.getFullYear(), l.getMonth() + 1, c.cutDay);
};
export const dueAfter = (c: Card, cut: Date) => {
  if (c.paymentDays && c.paymentDays > 0) {
    return addDays(cut, c.paymentDays);
  }
  return clampDay(cut.getFullYear(), c.dueDay > c.cutDay ? cut.getMonth() : cut.getMonth() + 1, c.dueDay);
};

export function cardStatus(db: DB, card: Card, t = today()) {
  const charges = db.expenses.filter((e) => e.cardId === card.id);
  const paid = db.payments.filter((p) => p.cardId === card.id).reduce((s, p) => s + p.amount, 0);
  const used = Math.max(0, charges.reduce((s, e) => s + e.amount, 0) - paid);
  const lc = lastCut(card, t);
  const nc = nextCut(card, t);
  const billed = charges.reduce((s, e) => s + billedAmount(e, lc), 0);
  const statement = Math.min(used, Math.max(0, billed - paid));
  let due = dueAfter(card, lc);
  const overdue = due < t && statement > 0;
  if (due < t && statement === 0) due = dueAfter(card, nc);
  const graceDays = card.paymentDays && card.paymentDays > 0 ? card.paymentDays : diffDays(dueAfter(card, lc), lc);
  return {
    used,
    available: Math.max(0, card.limit - used),
    statement,
    lastCut: lc,
    nextCut: nc,
    daysToCut: diffDays(nc, t),
    graceDays,
    due,
    daysToDue: diffDays(due, t),
    overdue,
  };
}

/* ---------- Mes ---------- */
export const ownExpensesInMonth = (db: DB, key: string) =>
  db.expenses
    .filter((e) => !e.forParents)
    .reduce((s, e) => s + installmentDates(e).filter((d) => ym(d) === key).length * monthlyAmount(e), 0);

export const incomeInMonth = (db: DB, key: string) =>
  db.incomes.filter((i) => i.date.startsWith(key)).reduce((s, i) => s + i.amount, 0);

export const pendingParents = (db: DB) => db.expenses.filter((e) => e.forParents && !e.reimbursed);

export function cashflow(db: DB, months = 6) {
  const t = today();
  return Array.from({ length: months }, (_, i) => {
    const key = ym(addMonths(t, i - (months - 1)));
    return { key, ingresos: incomeInMonth(db, key), gastos: ownExpensesInMonth(db, key) };
  });
}

/* ---------- Inversiones ---------- */
export function invValue(inv: Investment, db: DB) {
  const fxOf = (c: string) => (c === "USD" ? db.fx : 1);
  const cost = inv.qty * inv.avgPrice * fxOf(inv.currency);
  let value: number;
  let price: number | undefined;
  let live = false;
  if (inv.type === "fixed") {
    const days = inv.startDate ? Math.max(0, diffDays(today(), parse(inv.startDate))) : 0;
    value = inv.qty * inv.avgPrice * (1 + ((inv.rate ?? 0) / 100) * (days / 365)) * fxOf(inv.currency);
  } else {
    const q = db.prices[inv.symbol];
    live = !!q;
    price = q?.price ?? inv.avgPrice;
    value = inv.qty * price * fxOf(q?.currency ?? inv.currency);
  }
  return { cost, value, pnl: value - cost, pnlPct: cost ? ((value - cost) / cost) * 100 : 0, price, live };
}

export const portfolio = (db: DB) => {
  const rows = db.investments.map((i) => ({ inv: i, ...invValue(i, db) }));
  const value = rows.reduce((s, r) => s + r.value, 0);
  const cost = rows.reduce((s, r) => s + r.cost, 0);
  return { rows, value, cost, pnl: value - cost, pnlPct: cost ? ((value - cost) / cost) * 100 : 0 };
};

/* ---------- Patrimonio ---------- */
export function netWorth(db: DB) {
  const liquid = db.accounts.reduce((s, a) => s + a.balance, 0);
  const investments = portfolio(db).value;
  const debt = db.cards.reduce((s, c) => s + cardStatus(db, c).used, 0);
  const pending = pendingParents(db);
  const parentsPending = pending.reduce((s, e) => s + e.amount, 0);
  const parentsCardPending = pending.filter((e) => !!e.cardId).reduce((s, e) => s + e.amount, 0);
  const parentsCardDebt = Math.min(debt, parentsCardPending);
  const ownDebt = Math.max(0, debt - parentsCardDebt);
  // Patrimonio neto propio: separado de lo que se tiene que cobrar a los papás
  return {
    liquid,
    investments,
    debt,
    ownDebt,
    parentsPending,
    parentsCardDebt,
    total: liquid + investments - ownDebt,
  };
}

/* ---------- Ingresos recurrentes ---------- */
export function occurrences(r: RecurringIncome, fromExcl: Date, toIncl: Date): Date[] {
  const out: Date[] = [];
  for (let m = new Date(fromExcl.getFullYear(), fromExcl.getMonth(), 1, 12); m <= toIncl; m = addMonths(m, 1)) {
    const y = m.getFullYear();
    const mo = m.getMonth();
    const dim = daysInMonth(y, mo);
    const days = r.frequency === "monthly" ? [Math.min(r.day, dim)] : [15, dim];
    for (const d of days) {
      const dt = new Date(y, mo, d, 12);
      if (dt > fromExcl && dt <= toIncl) out.push(dt);
    }
  }
  return out;
}

export function nextPayday(r: RecurringIncome, t = today()) {
  const list = occurrences(r, t, addMonths(t, 2));
  return list[0] ?? t;
}

export const iso2 = iso;
