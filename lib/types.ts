export type AccountType = "cash" | "debit" | "savings";
export type Currency = "MXN" | "USD";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  color: string;
  /** Rendimiento anual % (ahorro) */
  yieldPct?: number;
}

export interface Card {
  id: string;
  name: string;
  bank: string;
  last4: string;
  limit: number;
  color: string;
  cutDay: number; // día de corte (1-31)
  dueDay: number; // día límite fijo (si no usa paymentDays)
  /** Días de gracia después del corte (ej. Nu: 15, BBVA: 20, Plata: 30) */
  paymentDays?: number;
}

export interface Income {
  id: string;
  concept: string;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  accountId: string;
  recurringId?: string;
}

export interface RecurringIncome {
  id: string;
  name: string;
  amount: number;
  frequency: "monthly" | "biweekly"; // biweekly = día 15 y fin de mes
  day: number; // sólo mensual
  accountId: string;
  auto: boolean; // true: se registra solo; false: sólo recordatorio
  lastApplied: string;
}

export interface Expense {
  id: string;
  concept: string;
  amount: number; // total de la compra
  category: string;
  date: string;
  accountId?: string; // pagado con cuenta
  cardId?: string; // pagado con tarjeta
  forParents: boolean; // reembolsable: suma a la deuda de la tarjeta, no a gastos propios
  reimbursed: boolean;
  reimbursedAt?: string;
  reimbursedAccountId?: string;
  receipt?: string; // data URL (o URL de Supabase Storage)
  msiMonths?: number; // si existe => compra a MSI
}

export interface CardPayment {
  id: string;
  cardId: string;
  accountId: string;
  amount: number;
  date: string;
}

export interface Transfer {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  date: string;
}

export type InvType = "stock" | "etf" | "crypto" | "fixed";

export interface Investment {
  id: string;
  type: InvType;
  symbol: string;
  name: string;
  qty: number; // renta fija: 1
  avgPrice: number; // renta fija: capital invertido
  currency: Currency;
  rate?: number; // renta fija: tasa anual %
  startDate?: string;
}

export interface PriceQuote {
  price: number;
  currency: Currency;
}

export interface Profile {
  role: "parent" | "child";
  email?: string;
  linkCode?: string;
  parentId?: string;
  parentEmail?: string;
}

export interface DB {
  profile?: Profile;
  accounts: Account[];
  cards: Card[];
  incomes: Income[];
  recurring: RecurringIncome[];
  expenses: Expense[];
  payments: CardPayment[];
  transfers: Transfer[];
  investments: Investment[];
  prices: Record<string, PriceQuote>;
  fx: number; // USD -> MXN
  pricesAt?: string;
  onboarded?: boolean;
}
