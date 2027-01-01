"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Account, Card, DB, Expense, Income, Investment, RecurringIncome } from "./types";
import { iso, today, uid } from "./format";
import { occurrences } from "./finance";
import type { User } from "@supabase/supabase-js";
import { emptyDB, seed } from "./mock";
import { isCloud, supabase } from "./supabase";
import { hasCloudDiff, loadAll, pushChanges } from "./cloud";
import { AuthScreen } from "@/components/AuthScreen";
import { Onboarding } from "@/components/Onboarding";

const KEY = "finanzas-db-v1";

type NewExpense = Omit<Expense, "id" | "reimbursed" | "forParents"> & { forParents?: boolean };

interface Store {
  db: DB;
  refreshing: boolean;
  cloud: boolean;
  userId?: string;
  reloadCloud: () => Promise<void>;
  syncError: string | null;
  userEmail?: string;
  signOut: () => void;
  addExpense: (e: NewExpense) => void;
  deleteExpense: (id: string) => void;
  attachReceipt: (id: string, dataUrl: string | undefined) => void;
  reimburse: (ids: string[], accountId: string) => void;
  addIncome: (i: Omit<Income, "id">) => void;
  deleteIncome: (id: string) => void;
  addRecurring: (r: Omit<RecurringIncome, "id" | "lastApplied">) => void;
  deleteRecurring: (id: string) => void;
  addAccount: (a: Omit<Account, "id">) => void;
  transfer: (fromId: string, toId: string, amount: number) => void;
  addCard: (c: Omit<Card, "id">) => void;
  updateCard: (id: string, patch: Partial<Omit<Card, "id">>) => void;
  deleteCard: (id: string) => void;
  payCard: (cardId: string, accountId: string, amount: number) => void;
  addInvestment: (i: Omit<Investment, "id">) => void;
  deleteInvestment: (id: string) => void;
  refreshPrices: () => Promise<void>;
  resetDemo: () => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("StoreProvider missing");
  return c;
};

/** Registra automáticamente los ingresos fijos con auto=true vencidos desde la última vez. */
function applyRecurring(db: DB): DB {
  const t = today();
  let next = db;
  for (const r of db.recurring) {
    const dates = occurrences(r, new Date(r.lastApplied + "T12:00:00"), t);
    if (!dates.length && r.lastApplied === iso(t)) continue;
    const created: Income[] = r.auto
      ? dates.map((d) => ({
          id: uid(),
          concept: r.name,
          amount: r.amount,
          category: "Otros",
          date: iso(d),
          accountId: r.accountId,
          recurringId: r.id,
        }))
      : [];
    const total = created.reduce((s, i) => s + i.amount, 0);
    next = {
      ...next,
      incomes: [...next.incomes, ...created],
      accounts: next.accounts.map((a) => (a.id === r.accountId ? { ...a, balance: a.balance + total } : a)),
      recurring: next.recurring.map((x) => (x.id === r.id ? { ...x, lastApplied: iso(t) } : x)),
    };
  }
  return next;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState<User | null | undefined>(isCloud ? undefined : null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const dbRef = useRef<DB | null>(null);
  dbRef.current = db;
  const loadedFor = useRef<string | null>(null);
  const userId = user === undefined ? undefined : user?.id ?? null;

  // Sesión (modo nube)
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Carga de datos: local (demo) o nube (tablas de Supabase, por usuario)
  const synced = useRef<DB | null>(null); // último estado confirmado en Supabase
  const syncingRef = useRef(false);
  const [retry, setRetry] = useState(0);

  const flushPending = useCallback(async (id: string) => {
    if (!supabase || !synced.current || !dbRef.current || loadedFor.current !== id) return;
    if (!hasCloudDiff(synced.current, dbRef.current)) return;
    const snap = dbRef.current;
    const prev = synced.current;
    syncingRef.current = true;
    try {
      const uploaded = await pushChanges(prev, snap, id);
      const ids = Object.keys(uploaded);
      synced.current = ids.length
        ? { ...snap, expenses: snap.expenses.map((e) => (uploaded[e.id] ? { ...e, receipt: uploaded[e.id] } : e)) }
        : snap;
      if (ids.length) {
        setDb((d) =>
          d
            ? {
                ...d,
                expenses: d.expenses.map((e) =>
                  uploaded[e.id] && e.receipt?.startsWith("data:") ? { ...e, receipt: uploaded[e.id] } : e
                ),
              }
            : d
        );
      }
      setSyncError(null);
    } catch (e) {
      const msg = (e as Error).message;
      console.error("sync", msg);
      setSyncError(msg);
      throw e;
    } finally {
      syncingRef.current = false;
    }
  }, []);

  const reload = useCallback(
    async (id: string, isCancelled: () => boolean = () => false) => {
      try {
        // Primero guardar cambios locales pendientes para nunca perder un gasto recién agregado
        if (synced.current && dbRef.current && loadedFor.current === id && hasCloudDiff(synced.current, dbRef.current)) {
          await flushPending(id).catch(() => {});
        }
        const loaded = await loadAll(id);
        if (isCancelled()) return;
        setLoadError(null);
        loadedFor.current = id;
        synced.current = loaded;
        // Conservar precios en memoria para no borrar cotizaciones ya cargadas
        const cur = dbRef.current;
        const merged: DB = cur
          ? { ...loaded, prices: cur.prices, fx: cur.fx || loaded.fx, pricesAt: cur.pricesAt }
          : loaded;
        setDb(applyRecurring(merged));
      } catch (e) {
        if (!isCancelled()) setLoadError((e as Error).message);
      }
    },
    [flushPending]
  );

  useEffect(() => {
    if (!supabase) {
      let d: DB;
      try {
        const raw = localStorage.getItem(KEY);
        d = raw ? (JSON.parse(raw) as DB) : seed();
      } catch {
        d = seed();
      }
      setDb(applyRecurring(d));
      return;
    }
    if (userId === undefined) return;
    if (userId === null) {
      loadedFor.current = null;
      synced.current = null;
      setDb(null);
      return;
    }
    let cancel = false;
    reload(userId, () => cancel);
    return () => {
      cancel = true;
    };
  }, [userId, reload]);

  // Al volver a la app o recuperar foco, refresca desde la nube
  useEffect(() => {
    if (!supabase || !userId) return;
    const refresh = () => {
      if (document.visibilityState === "visible" && !syncingRef.current) reload(userId);
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [userId, reload]);

  // Guardado: localStorage (demo) o cambios puntuales en Supabase (debounce corto)
  useEffect(() => {
    if (!db) return;
    if (!supabase) {
      try {
        localStorage.setItem(KEY, JSON.stringify(db));
      } catch {
        /* cuota llena (muchas fotos): se ignora */
      }
      return;
    }
    if (!userId || loadedFor.current !== userId || !synced.current) return;
    if (!hasCloudDiff(synced.current, db)) return;
    const t = setTimeout(() => {
      flushPending(userId).catch(() => {
        setTimeout(() => setRetry((n) => n + 1), 4000);
      });
    }, 180);
    return () => clearTimeout(t);
  }, [db, userId, retry, flushPending]);

  const up = useCallback((f: (d: DB) => DB) => setDb((p) => (p ? f(p) : p)), []);
  const bal = (accs: Account[], id: string | undefined, delta: number) =>
    id ? accs.map((a) => (a.id === id ? { ...a, balance: a.balance + delta } : a)) : accs;

  const refreshPrices = useCallback(async () => {
    const cur = dbRef.current;
    if (!cur || !cur.investments.length) return;
    const list = cur.investments.filter((i) => i.type !== "fixed");
    const stocks = list.filter((i) => i.type !== "crypto").map((i) => i.symbol);
    const crypto = list.filter((i) => i.type === "crypto").map((i) => i.symbol);
    setRefreshing(true);
    try {
      const r = await fetch(`/api/prices?stocks=${stocks.join(",")}&crypto=${crypto.join(",")}`);
      if (!r.ok) throw new Error("api");
      const j = await r.json();
      up((d) => ({ ...d, prices: { ...d.prices, ...j.prices }, fx: j.fx || d.fx, pricesAt: j.updatedAt }));
    } catch {
      /* sin conexión: se conservan últimos precios */
    } finally {
      setRefreshing(false);
    }
  }, [up]);

  const autoDone = useRef(false);
  useEffect(() => {
    if (db && !autoDone.current) {
      autoDone.current = true;
      refreshPrices();
    }
  }, [db, refreshPrices]);

  const loader = <div className="grid min-h-dvh place-items-center text-mute text-sm">Cargando…</div>;
  if (isCloud && user === undefined) return loader;
  if (isCloud && user === null) return <AuthScreen />;
  if (loadError)
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center text-sm">
        <div>
          <p className="font-semibold">No se pudieron cargar tus datos</p>
          <p className="mt-2 text-mute">{loadError}</p>
          <p className="mt-2 text-mute">¿Ya ejecutaste supabase/schema.sql?</p>
        </div>
      </div>
    );
  if (!db) return loader;
  if (isCloud && !db.onboarded)
    return <Onboarding role={db.profile?.role ?? "child"} onDone={() => up((d) => ({ ...d, onboarded: true }))} />;

  const store: Store = {
    db,
    refreshing,
    cloud: isCloud,
    userId: user?.id,
    reloadCloud: async () => {
      if (userId) await reload(userId);
    },
    syncError,
    userEmail: user?.email ?? undefined,
    signOut: () => {
      supabase?.auth.signOut();
    },
    addExpense: (e) =>
      up((d) => ({
        ...d,
        expenses: [{ ...e, id: uid(), forParents: !!e.forParents, reimbursed: false }, ...d.expenses],
        accounts: e.accountId && !e.cardId ? bal(d.accounts, e.accountId, -e.amount) : d.accounts,
      })),
    deleteExpense: (id) =>
      up((d) => {
        const e = d.expenses.find((x) => x.id === id);
        if (!e) return d;
        let accounts = e.accountId && !e.cardId ? bal(d.accounts, e.accountId, e.amount) : d.accounts;
        if (e.reimbursed) accounts = bal(accounts, e.reimbursedAccountId, -e.amount);
        return { ...d, expenses: d.expenses.filter((x) => x.id !== id), accounts };
      }),
    attachReceipt: (id, receipt) =>
      up((d) => ({ ...d, expenses: d.expenses.map((e) => (e.id === id ? { ...e, receipt } : e)) })),
    reimburse: (ids, accountId) =>
      up((d) => {
        const list = d.expenses.filter((e) => ids.includes(e.id) && e.forParents && !e.reimbursed);
        const total = list.reduce((s, e) => s + e.amount, 0);
        return {
          ...d,
          expenses: d.expenses.map((e) =>
            list.includes(e) ? { ...e, reimbursed: true, reimbursedAt: iso(today()), reimbursedAccountId: accountId } : e
          ),
          accounts: bal(d.accounts, accountId, total),
        };
      }),
    addIncome: (i) =>
      up((d) => ({ ...d, incomes: [{ ...i, id: uid() }, ...d.incomes], accounts: bal(d.accounts, i.accountId, i.amount) })),
    deleteIncome: (id) =>
      up((d) => {
        const i = d.incomes.find((x) => x.id === id);
        return i
          ? { ...d, incomes: d.incomes.filter((x) => x.id !== id), accounts: bal(d.accounts, i.accountId, -i.amount) }
          : d;
      }),
    addRecurring: (r) =>
      up((d) => ({ ...d, recurring: [...d.recurring, { ...r, id: uid(), lastApplied: iso(today()) }] })),
    deleteRecurring: (id) => up((d) => ({ ...d, recurring: d.recurring.filter((r) => r.id !== id) })),
    addAccount: (a) => up((d) => ({ ...d, accounts: [...d.accounts, { ...a, id: uid() }] })),
    transfer: (fromId, toId, amount) =>
      up((d) => ({
        ...d,
        accounts: bal(bal(d.accounts, fromId, -amount), toId, amount),
        transfers: [{ id: uid(), fromId, toId, amount, date: iso(today()) }, ...d.transfers],
      })),
    addCard: (c) => up((d) => ({ ...d, cards: [...d.cards, { ...c, id: uid() }] })),
    updateCard: (id, patch) =>
      up((d) => ({ ...d, cards: d.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    deleteCard: (id) =>
      up((d) => ({
        ...d,
        cards: d.cards.filter((c) => c.id !== id),
        expenses: d.expenses.filter((e) => e.cardId !== id),
        payments: d.payments.filter((p) => p.cardId !== id),
      })),
    payCard: (cardId, accountId, amount) =>
      up((d) => ({
        ...d,
        payments: [{ id: uid(), cardId, accountId, amount, date: iso(today()) }, ...d.payments],
        accounts: bal(d.accounts, accountId, -amount),
      })),
    addInvestment: (i) => {
      up((d) => ({ ...d, investments: [...d.investments, { ...i, id: uid() }] }));
      setTimeout(refreshPrices, 50);
    },
    deleteInvestment: (id) => up((d) => ({ ...d, investments: d.investments.filter((i) => i.id !== id) })),
    refreshPrices,
    resetDemo: () => setDb(seed()),
  };

  return (
    <Ctx.Provider value={store}>
      {syncError && (
        <div
          role="alert"
          className="fixed inset-x-4 z-50 mx-auto flex max-w-[430px] items-center justify-between gap-2 rounded-2xl border border-rose-500/35 bg-surface px-3.5 py-2.5 text-xs text-rose-500 shadow-lg"
          style={{ top: "max(env(safe-area-inset-top), 10px)" }}
        >
          <span className="min-w-0 flex-1 truncate">Error al guardar en la nube: {syncError}</span>
          <button
            type="button"
            onClick={() => {
              setSyncError(null);
              if (userId) flushPending(userId).catch(() => {});
            }}
            className="shrink-0 rounded-lg bg-rose-500/15 px-2.5 py-1 font-semibold text-rose-500"
          >
            Reintentar
          </button>
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}
