import { Card, DB, Expense, Income, Investment } from "./types";
import { addDays, iso, today, uid } from "./format";
import { billedAmount, lastCut, occurrences } from "./finance";
import { addMonths } from "./format";

/** Cuenta nueva: todo en cero. */
export const emptyDB = (): DB => ({
  accounts: [], cards: [], incomes: [], recurring: [], expenses: [], payments: [], transfers: [], investments: [], prices: {}, fx: 18, onboarded: false,
});

/** Datos de ejemplo realistas, relativos a la fecha actual. */
export function seed(): DB {
  const t = today();
  const ago = (n: number) => iso(addDays(t, -n));

  const accounts = [
    { id: "a1", name: "Efectivo", type: "cash" as const, balance: 1850, color: "#16a34a" },
    { id: "a2", name: "BBVA Débito", type: "debit" as const, balance: 24320.55, color: "#2563eb" },
    { id: "a3", name: "Nu Cajitas", type: "savings" as const, balance: 58000, color: "#7c3aed", yieldPct: 13 },
  ];

  const cards: Card[] = [
    { id: "c1", name: "Azul", bank: "BBVA", last4: "4521", limit: 60000, color: "#1e3a8a", cutDay: 12, dueDay: 2, paymentDays: 20 },
    { id: "c2", name: "Nu Morada", bank: "Nu", last4: "8830", limit: 45000, color: "#6d28d9", cutDay: 25, dueDay: 10, paymentDays: 15 },
    { id: "c3", name: "Plata Card", bank: "Plata", last4: "1009", limit: 80000, color: "#0f766e", cutDay: 5, dueDay: 5, paymentDays: 30 },
  ];

  const recurring = [
    { id: "r1", name: "Nómina", amount: 19500, frequency: "biweekly" as const, day: 15, accountId: "a2", auto: true, lastApplied: iso(t) },
    { id: "r2", name: "Freelance diseño", amount: 6000, frequency: "monthly" as const, day: 8, accountId: "a2", auto: false, lastApplied: iso(t) },
  ];

  const incomes: Income[] = [];
  for (const r of recurring) {
    for (const d of occurrences(r, addDays(t, -170), t)) {
      incomes.push({ id: uid(), concept: r.name, amount: r.amount, category: "Otros", date: iso(d), accountId: r.accountId, recurringId: r.id });
    }
  }
  incomes.push(
    { id: uid(), concept: "Venta de bicicleta", amount: 3500, category: "Venta", date: ago(20), accountId: "a1" },
    { id: uid(), concept: "Reembolso de seguro", amount: 1280, category: "Reembolso", date: ago(9), accountId: "a2" },
    { id: uid(), concept: "Bono extra", amount: 4000, category: "Extra", date: ago(48), accountId: "a2" },
  );

  const expenses: Expense[] = [];
  const add = (concept: string, amount: number, category: string, daysAgo: number, o: Partial<Expense> = {}) => {
    if (daysAgo < 0) return;
    expenses.push({ id: uid(), concept, amount, category, date: ago(daysAgo), forParents: false, reimbursed: false, ...o });
  };

  // Gastos recurrentes de 6 meses
  for (let m = 0; m < 6; m++) {
    const b = m * 30;
    const v = (n: number) => Math.round(n * (0.9 + ((m * 7 + n) % 5) * 0.05));
    add("Renta", 9500, "Hogar", b + 1, { accountId: "a2" });
    add("Súper Walmart", v(1800), "Súper", b + 4, { cardId: "c1" });
    add("Súper Soriana", v(1350), "Súper", b + 16, { cardId: "c2" });
    add("Gasolina", v(900), "Transporte", b + 6, { cardId: "c1" });
    add("Gasolina", v(850), "Transporte", b + 19, { cardId: "c2" });
    add("Netflix + Spotify", 389, "Ocio", b + 10, { cardId: "c2" });
    add("Internet Telmex", 599, "Servicios", b + 13, { accountId: "a2" });
    add("Luz CFE", v(640), "Servicios", b + 21, { accountId: "a2" });
    add("Cena con amigos", v(1150), "Comida", b + 8, { cardId: "c3" });
    add("Tacos", v(260), "Comida", b + 3, { accountId: "a1" });
    add("Uber", v(210), "Transporte", b + 11, { cardId: "c1" });
    add("Farmacia", v(430), "Salud", b + 24, { accountId: "a2" });
  }
  add("Café Starbucks", 98, "Comida", 0, { accountId: "a1" });
  add("Cine", 340, "Ocio", 2, { cardId: "c3" });

  // MSI
  add("iPhone 16", 24000, "Compras", 125, { cardId: "c3", msiMonths: 12 });
  add("Laptop Lenovo", 18000, "Compras", 70, { cardId: "c1", msiMonths: 6 });
  add("Smart TV 55\"", 15600, "Hogar", 95, { cardId: "c2", msiMonths: 18 });
  add("Sillón", 9600, "Hogar", 12, { cardId: "c1", msiMonths: 3 });
  add("Curso de inglés", 7200, "Educación", 2, { cardId: "c3", msiMonths: 9 });

  // Compras para papás (tarjeta)
  add("Medicamentos papá", 2350, "Salud", 5, { cardId: "c1", forParents: true });
  add("Súper mamá", 1680.5, "Súper", 14, { cardId: "c2", forParents: true });
  add("Boiler nuevo", 6200, "Hogar", 26, { cardId: "c1", forParents: true });
  add("Lentes papá", 3400, "Salud", 38, { cardId: "c3", forParents: true });
  add("Cena aniversario papás", 2100, "Comida", 55, { cardId: "c1", forParents: true, reimbursed: true, reimbursedAt: ago(40), reimbursedAccountId: "a2" });

  // Pagos previos: se liquida todo lo facturado hasta dos cortes atrás
  const payments = cards.map((c) => {
    const cut = addMonths(lastCut(c, t), -1);
    const billed = expenses.filter((e) => e.cardId === c.id).reduce((s, e) => s + billedAmount(e, cut), 0);
    return { id: uid(), cardId: c.id, accountId: "a2", amount: Math.round(billed * 100) / 100, date: iso(addDays(cut, 20)) };
  });

  const investments: Investment[] = [
    { id: "i1", type: "etf", symbol: "VOO", name: "Vanguard S&P 500", qty: 6.5, avgPrice: 468.2, currency: "USD" },
    { id: "i2", type: "stock", symbol: "AAPL", name: "Apple", qty: 12, avgPrice: 182.4, currency: "USD" },
    { id: "i3", type: "stock", symbol: "NVDA", name: "NVIDIA", qty: 8, avgPrice: 112.5, currency: "USD" },
    { id: "i4", type: "crypto", symbol: "BTC", name: "Bitcoin", qty: 0.045, avgPrice: 64000, currency: "USD" },
    { id: "i5", type: "crypto", symbol: "ETH", name: "Ethereum", qty: 0.8, avgPrice: 2900, currency: "USD" },
    { id: "i6", type: "fixed", symbol: "CETES28", name: "CETES 28 días", qty: 1, avgPrice: 30000, currency: "MXN", rate: 9.3, startDate: ago(200) },
    { id: "i7", type: "fixed", symbol: "PAGARE", name: "Pagaré Hey Banco 1 año", qty: 1, avgPrice: 20000, currency: "MXN", rate: 10.5, startDate: ago(120) },
  ];

  // Precios de respaldo (se reemplazan con /api/prices)
  const prices: DB["prices"] = {
    VOO: { price: 545, currency: "USD" },
    AAPL: { price: 255, currency: "USD" },
    NVDA: { price: 140, currency: "USD" },
    BTC: { price: 95000, currency: "USD" },
    ETH: { price: 3400, currency: "USD" },
  };

  return { accounts, cards, incomes, recurring, expenses, payments, transfers: [], investments, prices, fx: 20.2 };
}
