"use client";
import { useCallback, useEffect, useState } from "react";
import { Card, SectionTitle, Select, Sheet } from "./ui";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { fmtDate, mxn } from "@/lib/format";

interface Pay { id: string; expense_ids: string[]; amount: number; note: string | null; created_at: string }

/** Vinculación con el papá y confirmación de pagos que él registra (solo nube, rol hijo). */
export function ParentLink() {
  const { db, cloud, userId, reloadCloud, reimburse } = useStore();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pays, setPays] = useState<Pay[]>([]);
  const [confirm, setConfirm] = useState<Pay | null>(null);
  const [acc, setAcc] = useState(db.accounts.find((a) => a.type === "debit")?.id ?? db.accounts[0]?.id ?? "");
  const profile = db.profile;

  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data } = await supabase.from("parent_payments").select("id,expense_ids,amount,note,created_at").eq("child_id", userId).eq("status", "pending").order("created_at", { ascending: false });
    setPays(((data ?? []) as Pay[]).map((p) => ({ ...p, amount: Number(p.amount) })));
  }, [userId]);

  useEffect(() => {
    load();
  }, [load, profile?.parentId]);

  if (!cloud || profile?.role !== "child") return null;

  const link = async () => {
    setBusy(true);
    setErr(null);
    const { error } = await supabase!.rpc("link_parent", { code });
    setBusy(false);
    if (error) return setErr(error.message);
    setCode("");
    reloadCloud();
  };

  const unlink = async () => {
    await supabase!.from("profiles").update({ parent_id: null, parent_email: null }).eq("user_id", userId!);
    reloadCloud();
  };

  const setStatus = async (p: Pay, status: "confirmed" | "rejected") => {
    await supabase!.from("parent_payments").update({ status, confirmed_at: new Date().toISOString() }).eq("id", p.id);
    load();
  };

  return (
    <>
      {pays.map((p) => (
        <Card key={p.id} className="mb-3 border-amber-500/50 !bg-amber-500/10">
          <p className="text-sm font-semibold">💸 {profile?.parentEmail ?? "Tu papá"} registró un pago</p>
          <p className="num mt-1 text-2xl font-bold">{mxn(p.amount)}</p>
          <p className="text-xs text-mute">{p.expense_ids.length} compra(s) · {fmtDate(p.created_at.slice(0, 10))}{p.note ? ` · ${p.note}` : ""}</p>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setConfirm(p)}>Sí, ya me llegó</button>
            <button className="btn btn-ghost" onClick={() => setStatus(p, "rejected")}>No</button>
          </div>
        </Card>
      ))}

      <SectionTitle>Vinculación con papá/mamá</SectionTitle>
      <Card>
        {profile?.parentId ? (
          <div className="flex items-center justify-between">
            <div><p className="text-xs text-mute">Vinculado con</p><p className="text-sm font-semibold">{profile.parentEmail}</p></div>
            <button className="text-xs text-mute underline" onClick={unlink}>Desvincular</button>
          </div>
        ) : (
          <>
            <p className="text-xs text-mute">Pídele a tu papá/mamá su código (lo ve en su pestaña Hijos) para que vea lo que te debe.</p>
            <div className="mt-2 flex gap-2">
              <input className="input uppercase" placeholder="CÓDIGO" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
              <button className="btn btn-primary" disabled={busy || code.trim().length < 4} onClick={link}>Vincular</button>
            </div>
            {err && <p className="mt-2 text-sm text-rose-500">{err}</p>}
          </>
        )}
      </Card>

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="¿A qué cuenta entró el dinero?">
        {confirm && (
          <div>
            <p className="mt-2 text-sm text-mute">{mxn(confirm.amount)} · {confirm.expense_ids.length} compra(s)</p>
            <label className="label">Cuenta</label>
            <Select value={acc} onChange={setAcc}>{db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
            <button className="btn btn-primary mt-5 w-full" disabled={!acc} onClick={async () => { reimburse(confirm.expense_ids, acc); await setStatus(confirm, "confirmed"); setConfirm(null); }}>Confirmar</button>
          </div>
        )}
      </Sheet>
    </>
  );
}
