"use client";
import { useCallback, useEffect, useState } from "react";
import { Banknote, Check, Link2, RefreshCw, Unlink, X } from "lucide-react";
import { Card, SectionTitle, Select, Sheet } from "./ui";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { fmtDate, mxn } from "@/lib/format";

interface Pay {
  id: string;
  expense_ids: string[];
  amount: number;
  note: string | null;
  created_at: string;
}

/** Vinculación con el papá y confirmación de pagos que él registra (solo nube, rol hijo). */
export function ParentLink() {
  const { db, cloud, userId, reloadCloud, reimburse } = useStore();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pays, setPays] = useState<Pay[]>([]);
  const [confirm, setConfirm] = useState<Pay | null>(null);
  const [acc, setAcc] = useState(db.accounts.find((a) => a.type === "debit")?.id ?? db.accounts[0]?.id ?? "");
  const profile = db.profile;

  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data } = await supabase
      .from("parent_payments")
      .select("id,expense_ids,amount,note,created_at")
      .eq("child_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    setPays(((data ?? []) as Pay[]).map((p) => ({ ...p, amount: Number(p.amount) })));
  }, [userId]);

  useEffect(() => {
    load();
  }, [load, profile?.parentId]);

  // Refresco automático cuando papá registra un pago o cambia la vinculación
  useEffect(() => {
    const sb = supabase;
    if (!sb || !userId || profile?.role !== "child") return;
    const channel = sb
      .channel(`papas-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "parent_payments", filter: `child_id=eq.${userId}` }, () => load())
      .subscribe();

    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 15000);

    return () => {
      sb.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
      clearInterval(interval);
    };
  }, [userId, profile?.role, load]);

  if (!cloud || profile?.role !== "child") return null;

  const link = async () => {
    setBusy(true);
    setErr(null);
    const { error } = await supabase!.rpc("link_parent", { code });
    setBusy(false);
    if (error) return setErr(error.message);
    setCode("");
    await reloadCloud();
    await load();
  };

  const unlink = async () => {
    await supabase!.from("profiles").update({ parent_id: null, parent_email: null }).eq("user_id", userId!);
    await reloadCloud();
  };

  const refreshAll = async () => {
    setSyncing(true);
    try {
      await Promise.all([reloadCloud(), load()]);
    } finally {
      setSyncing(false);
    }
  };

  const setStatus = async (p: Pay, status: "confirmed" | "rejected") => {
    await supabase!.from("parent_payments").update({ status, confirmed_at: new Date().toISOString() }).eq("id", p.id);
    load();
  };

  return (
    <>
      {pays.map((p) => (
        <Card key={p.id} className="mt-3.5 !border-amber-500/35 !bg-amber-500/10">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-500">
              <Banknote size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{profile?.parentEmail ?? "Tu papá"} registró un pago</p>
              <p className="num mt-0.5 text-2xl font-bold text-ink">{mxn(p.amount)}</p>
              <p className="mt-0.5 text-xs text-mute">
                {p.expense_ids.length} compra(s) — {fmtDate(p.created_at.slice(0, 10))}
                {p.note ? ` (${p.note})` : ""}
              </p>
            </div>
          </div>
          <div className="mt-3.5 flex gap-2">
            <button type="button" className="btn btn-primary flex-1" onClick={() => setConfirm(p)}>
              <Check size={15} aria-hidden="true" />
              Sí, ya me llegó
            </button>
            <button type="button" className="btn btn-ghost !px-3.5" onClick={() => setStatus(p, "rejected")}>
              <X size={15} aria-hidden="true" />
              No
            </button>
          </div>
        </Card>
      ))}

      <SectionTitle
        right={
          profile?.parentId ? (
            <button
              type="button"
              disabled={syncing}
              onClick={refreshAll}
              className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-accent"
            >
              <RefreshCw size={13} className={syncing ? "animate-spin" : ""} aria-hidden="true" />
              {syncing ? "Sincronizando…" : "Sincronizar"}
            </button>
          ) : undefined
        }
      >
        Vinculación familiar
      </SectionTitle>
      <Card>
        {profile?.parentId ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">
                <Link2 size={17} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-mute">Vinculado con</p>
                <p className="truncate text-sm font-semibold text-ink">{profile.parentEmail}</p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost !px-3 text-xs text-mute hover:text-rose-500"
              onClick={unlink}
            >
              <Unlink size={14} aria-hidden="true" />
              Desvincular
            </button>
          </div>
        ) : (
          <div>
            <label htmlFor="parent-link-code" className="block text-xs leading-relaxed text-mute">
              Pídele a tu papá o mamá su código (visible en su pestaña Hijos) para que pueda consultar lo pendiente.
            </label>
            <div className="mt-3 flex gap-2">
              <input
                id="parent-link-code"
                name="parentCode"
                autoComplete="off"
                spellCheck={false}
                className="input font-mono uppercase tracking-widest"
                placeholder="ABC123…"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary shrink-0"
                disabled={busy || code.trim().length < 4}
                onClick={link}
              >
                {busy ? "Vinculando…" : "Vincular"}
              </button>
            </div>
            {err && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-500">
                {err}
              </p>
            )}
          </div>
        )}
      </Card>

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="¿A qué cuenta entró el dinero?">
        {confirm && (
          <div>
            <div className="mt-2 rounded-2xl bg-surface2 p-3.5" style={{ border: "1px solid var(--glass-border)" }}>
              <p className="text-xs text-mute">{confirm.expense_ids.length} compra(s)</p>
              <p className="num mt-0.5 text-2xl font-bold text-ink">{mxn(confirm.amount)}</p>
            </div>
            <label htmlFor="parent-confirm-acc" className="label">
              Cuenta destino
            </label>
            <Select id="parent-confirm-acc" value={acc} onChange={setAcc}>
              {db.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
            <button
              type="button"
              className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
              disabled={!acc}
              onClick={async () => {
                reimburse(confirm.expense_ids, acc);
                await setStatus(confirm, "confirmed");
                setConfirm(null);
              }}
            >
              Confirmar depósito
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
