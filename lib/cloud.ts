import { supabase } from "./supabase";
import { emptyDB } from "./mock";
import type { DB } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;
interface Tbl {
  table: string;
  to: (x: any, userId: string) => Row;
  from: (r: Row) => any;
}

const num = (v: unknown) => Number(v);
const opt = <T,>(v: T | null | undefined) => (v === null || v === undefined ? undefined : v);
const optNum = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));

const TABLES: Record<string, Tbl> = {
  accounts: {
    table: "accounts",
    to: (a, userId) => ({
      id: a.id,
      user_id: userId,
      name: a.name,
      type: a.type,
      balance: a.balance,
      color: a.color,
      yield_pct: a.yieldPct ?? null,
    }),
    from: (r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      balance: num(r.balance),
      color: r.color,
      yieldPct: optNum(r.yield_pct),
    }),
  },
  cards: {
    table: "cards",
    to: (c, userId) => ({
      id: c.id,
      user_id: userId,
      name: c.name,
      bank: c.bank,
      last4: c.last4,
      credit_limit: c.limit,
      color: c.color,
      cut_day: c.cutDay,
      due_day: c.dueDay,
      ...(c.paymentDays !== undefined ? { payment_days: c.paymentDays } : {}),
    }),
    from: (r) => ({
      id: r.id,
      name: r.name,
      bank: r.bank,
      last4: r.last4,
      limit: num(r.credit_limit),
      color: r.color,
      cutDay: r.cut_day,
      dueDay: r.due_day,
      paymentDays: optNum(r.payment_days),
    }),
  },
  recurring: {
    table: "recurring_incomes",
    to: (x, userId) => ({
      id: x.id,
      user_id: userId,
      name: x.name,
      amount: x.amount,
      frequency: x.frequency,
      day: x.day,
      account_id: x.accountId,
      auto: x.auto,
      last_applied: x.lastApplied,
    }),
    from: (r) => ({
      id: r.id,
      name: r.name,
      amount: num(r.amount),
      frequency: r.frequency,
      day: r.day,
      accountId: r.account_id,
      auto: r.auto,
      lastApplied: r.last_applied,
    }),
  },
  incomes: {
    table: "incomes",
    to: (i, userId) => ({
      id: i.id,
      user_id: userId,
      concept: i.concept,
      amount: i.amount,
      category: i.category,
      date: i.date,
      account_id: i.accountId,
      recurring_id: i.recurringId ?? null,
    }),
    from: (r) => ({
      id: r.id,
      concept: r.concept,
      amount: num(r.amount),
      category: r.category,
      date: r.date,
      accountId: r.account_id,
      recurringId: opt(r.recurring_id),
    }),
  },
  expenses: {
    table: "expenses",
    to: (e, userId) => ({
      id: e.id,
      user_id: userId,
      concept: e.concept,
      amount: e.amount,
      category: e.category,
      date: e.date,
      account_id: e.accountId ?? null,
      card_id: e.cardId ?? null,
      for_parents: !!e.forParents,
      reimbursed: !!e.reimbursed,
      reimbursed_at: e.reimbursedAt ?? null,
      reimbursed_account_id: e.reimbursedAccountId ?? null,
      receipt_url: e.receipt ?? null,
      msi_months: e.msiMonths ?? null,
    }),
    from: (r) => ({
      id: r.id,
      concept: r.concept,
      amount: num(r.amount),
      category: r.category,
      date: r.date,
      accountId: opt(r.account_id),
      cardId: opt(r.card_id),
      forParents: !!r.for_parents,
      reimbursed: !!r.reimbursed,
      reimbursedAt: opt(r.reimbursed_at),
      reimbursedAccountId: opt(r.reimbursed_account_id),
      receipt: opt(r.receipt_url),
      msiMonths: opt(r.msi_months),
    }),
  },
  payments: {
    table: "card_payments",
    to: (p, userId) => ({
      id: p.id,
      user_id: userId,
      card_id: p.cardId,
      account_id: p.accountId,
      amount: p.amount,
      date: p.date,
    }),
    from: (r) => ({
      id: r.id,
      cardId: r.card_id,
      accountId: r.account_id,
      amount: num(r.amount),
      date: r.date,
    }),
  },
  transfers: {
    table: "transfers",
    to: (t, userId) => ({
      id: t.id,
      user_id: userId,
      from_id: t.fromId,
      to_id: t.toId,
      amount: t.amount,
      date: t.date,
    }),
    from: (r) => ({
      id: r.id,
      fromId: r.from_id,
      toId: r.to_id,
      amount: num(r.amount),
      date: r.date,
    }),
  },
  investments: {
    table: "investments",
    to: (i, userId) => ({
      id: i.id,
      user_id: userId,
      type: i.type,
      symbol: i.symbol,
      name: i.name,
      qty: i.qty,
      avg_price: i.avgPrice,
      currency: i.currency,
      rate: i.rate ?? null,
      start_date: i.startDate ?? null,
    }),
    from: (r) => ({
      id: r.id,
      type: r.type,
      symbol: r.symbol,
      name: r.name,
      qty: num(r.qty),
      avgPrice: num(r.avg_price),
      currency: r.currency,
      rate: optNum(r.rate),
      startDate: opt(r.start_date),
    }),
  },
};

// Orden respetando llaves foráneas (al borrar se usa el inverso)
const ORDER = ["accounts", "cards", "recurring", "incomes", "expenses", "payments", "transfers", "investments"] as const;

export function hasCloudDiff(prev: DB, next: DB): boolean {
  if (!!prev.onboarded !== !!next.onboarded) return true;
  for (const k of ORDER) {
    const a = prev[k] as { id: string }[];
    const b = next[k] as { id: string }[];
    if (a.length !== b.length) return true;
    const map = new Map(a.map((x) => [x.id, JSON.stringify(x)]));
    for (const x of b) {
      if (map.get(x.id) !== JSON.stringify(x)) return true;
    }
  }
  return false;
}

export async function loadAll(userId: string): Promise<DB> {
  const sb = supabase!;
  const results = await Promise.all([
    // Filtrar explícitamente por user_id para que un papá no mezcle gastos de sus hijos en sus propias finanzas
    ...ORDER.map((k) => sb.from(TABLES[k].table).select("*").eq("user_id", userId)),
    sb.from("profiles").select("onboarded,role,email,link_code,parent_id,parent_email").eq("user_id", userId).maybeSingle(),
  ]);
  const db: any = emptyDB();
  ORDER.forEach((k, i) => {
    const { data, error } = results[i] as { data: Row[] | null; error: { message: string } | null };
    if (error) throw new Error(`${TABLES[k].table}: ${error.message}`);
    db[k] = (data ?? []).map(TABLES[k].from);
  });
  const prof = results[ORDER.length] as { data: Row | null; error: { message: string } | null };
  if (prof.error) throw new Error(`profiles: ${prof.error.message}`);
  db.onboarded = !!prof.data?.onboarded;
  db.profile = {
    role: prof.data?.role === "parent" ? "parent" : "child",
    email: opt(prof.data?.email),
    linkCode: opt(prof.data?.link_code),
    parentId: opt(prof.data?.parent_id),
    parentEmail: opt(prof.data?.parent_email),
  };
  return db as DB;
}

const dataUrlToBlob = async (u: string) => (await fetch(u)).blob();

/**
 * Sube a Supabase solo lo que cambió entre `prev` y `next`.
 * Devuelve un mapa id->URL de los tickets que se subieron a Storage.
 */
export async function pushChanges(prev: DB, next: DB, userId: string): Promise<Record<string, string>> {
  const sb = supabase!;
  const uploaded: Record<string, string> = {};

  for (const k of ORDER) {
    const before = new Map((prev[k] as { id: string }[]).map((x) => [x.id, JSON.stringify(x)]));
    const changed = (next[k] as { id: string }[]).filter((x) => before.get(x.id) !== JSON.stringify(x));
    if (!changed.length) continue;

    const rows: Row[] = [];
    for (const x of changed as any[]) {
      let item = x;
      if (k === "expenses" && typeof x.receipt === "string" && x.receipt.startsWith("data:")) {
        const path = `${userId}/${x.id}-${Date.now()}.jpg`;
        const { error } = await sb.storage.from("tickets").upload(path, await dataUrlToBlob(x.receipt), { contentType: "image/jpeg" });
        if (error) throw new Error(`storage: ${error.message}`);
        const url = sb.storage.from("tickets").getPublicUrl(path).data.publicUrl;
        uploaded[x.id] = url;
        item = { ...x, receipt: url };
      }
      rows.push(TABLES[k].to(item, userId));
    }
    let { error } = await sb.from(TABLES[k].table).upsert(rows);
    // Respaldo si todavía no se ha ejecutado migration_v2.sql (columna payment_days)
    if (error && k === "cards" && error.message.includes("payment_days")) {
      const fallbackRows = rows.map(({ payment_days: _omit, ...rest }) => rest);
      const retry = await sb.from(TABLES[k].table).upsert(fallbackRows);
      error = retry.error;
    }
    if (error) throw new Error(`${TABLES[k].table}: ${error.message}`);
  }

  for (const k of [...ORDER].reverse()) {
    const now = new Set((next[k] as { id: string }[]).map((x) => x.id));
    const gone = (prev[k] as { id: string }[]).filter((x) => !now.has(x.id)).map((x) => x.id);
    if (!gone.length) continue;
    const { error } = await sb.from(TABLES[k].table).delete().in("id", gone);
    if (error) throw new Error(`${TABLES[k].table}: ${error.message}`);
  }

  if (!!prev.onboarded !== !!next.onboarded) {
    const { error } = await sb.from("profiles").upsert({ user_id: userId, onboarded: !!next.onboarded });
    if (error) throw new Error(`profiles: ${error.message}`);
  }
  return uploaded;
}
