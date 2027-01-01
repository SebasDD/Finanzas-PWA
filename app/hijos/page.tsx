"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, ImageIcon, X } from "lucide-react";
import { Card, Empty, PageHeader, SectionTitle } from "@/components/ui";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { fmtDate, mxn } from "@/lib/format";

interface Kid { user_id: string; email: string }
interface Exp { id: string; user_id: string; concept: string; amount: number; date: string; receipt_url: string | null; reimbursed: boolean }
interface Pay { id: string; child_id: string; expense_ids: string[]; amount: number; note: string | null; status: "pending" | "confirmed" | "rejected"; created_at: string }

const STATUS = { pending: ["En espera de confirmación", "text-amber-500"], confirmed: ["Confirmado", "text-emerald-500"], rejected: ["Rechazado", "text-rose-500"] } as const;

export default function Hijos() {
  const { db, userId } = useStore();
  const profile = db.profile;
  const [kids, setKids] = useState<Kid[]>([]);
  const [exps, setExps] = useState<Exp[]>([]);
  const [pays, setPays] = useState<Pay[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    const [k, e, p] = await Promise.all([
      supabase.from("profiles").select("user_id,email").eq("parent_id", userId),
      supabase.from("expenses").select("id,user_id,concept,amount,date,receipt_url,reimbursed").eq("for_parents", true).neq("user_id", userId).order("date", { ascending: false }),
      supabase.from("parent_payments").select("*").eq("parent_id", userId).order("created_at", { ascending: false }),
    ]);
    const error = k.error || e.error || p.error;
    if (error) return setErr(error.message);
    setErr(null);
    setKids((k.data ?? []) as Kid[]);
    setExps(((e.data ?? []) as Exp[]).map((x) => ({ ...x, amount: Number(x.amount) })));
    setPays(((p.data ?? []) as Pay[]).map((x) => ({ ...x, amount: Number(x.amount) })));
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!supabase) return <><PageHeader title="Hijos" /><Card><Empty text="Esta sección requiere conexión a Supabase." /></Card></>;

  const inPending = new Set(pays.filter((p) => p.status === "pending").flatMap((p) => p.expense_ids));
  const owedOf = (kid: string) => exps.filter((e) => e.user_id === kid && !e.reimbursed && !inPending.has(e.id));
  const totalOwed = kids.reduce((s, k) => s + owedOf(k.user_id).reduce((a, e) => a + e.amount, 0), 0);

  const register = async (kid: Kid) => {
    const list = owedOf(kid.user_id).filter((e) => sel.includes(e.id));
    if (!list.length) return;
    const { error } = await supabase!.from("parent_payments").insert({
      child_id: kid.user_id, expense_ids: list.map((e) => e.id), amount: list.reduce((s, e) => s + e.amount, 0), note: note.trim() || null,
    });
    if (error) return setErr(error.message);
    setSel([]);
    setNote("");
    load();
  };

  const cancel = async (id: string) => {
    const { error } = await supabase!.from("parent_payments").delete().eq("id", id);
    if (error) setErr(error.message);
    load();
  };

  return (
    <>
      <PageHeader title="Hijos" sub="Lo que debes" />
      <div className="rounded-[2rem] bg-gradient-to-br from-amber-500 to-rose-600 p-6 text-white shadow-xl">
        <p className="text-sm opacity-80">Total que le debes a tus hijos</p>
        <p className="num mt-1 text-4xl font-bold">{mxn(totalOwed)}</p>
        <p className="mt-2 text-xs opacity-80">Sin contar pagos que ya registraste y están por confirmar</p>
      </div>

      <Card className="mt-3">
        <p className="text-xs text-mute">Tu código para vincular a tus hijos</p>
        <div className="mt-1 flex items-center justify-between">
          <p className="num text-3xl font-bold tracking-widest">{profile?.linkCode ?? "——"}</p>
          <button className="btn btn-ghost !px-3 !py-2" onClick={() => { navigator.clipboard?.writeText(profile?.linkCode ?? ""); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            {copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copiado" : "Copiar"}
          </button>
        </div>
        <p className="mt-2 text-xs text-mute">Tu hijo lo escribe en su pestaña “Papás” → Vincular.</p>
      </Card>

      {err && <p className="mt-3 text-sm text-rose-500">{err}</p>}
      {kids.length === 0 && <Card className="mt-3"><Empty text="Aún no tienes hijos vinculados." /></Card>}

      {kids.map((kid) => {
        const owed = owedOf(kid.user_id);
        const picked = owed.filter((e) => sel.includes(e.id));
        const mine = pays.filter((p) => p.child_id === kid.user_id);
        return (
          <div key={kid.user_id}>
            <SectionTitle>{kid.email}</SectionTitle>
            <Card className="py-1">
              {owed.length === 0 && <Empty text="No le debes nada 🎉" />}
              {owed.map((e) => (
                <div key={e.id} className="row">
                  <div className="flex items-center gap-3">
                    <input type="checkbox" className="h-5 w-5 accent-indigo-500" checked={sel.includes(e.id)} onChange={() => setSel((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]))} />
                    <div>
                      <p className="text-sm font-semibold">{e.concept}</p>
                      <p className="text-xs text-mute">{fmtDate(e.date)}</p>
                      {e.receipt_url && <button onClick={() => setView(e.receipt_url)} className="mt-1 flex items-center gap-1 text-xs text-accent"><ImageIcon size={12} />Ver ticket</button>}
                    </div>
                  </div>
                  <p className="num font-semibold">{mxn(e.amount)}</p>
                </div>
              ))}
            </Card>
            {picked.length > 0 && (
              <div className="mt-2 space-y-2">
                <input className="input" placeholder="Nota (opcional): transferencia, efectivo…" value={note} onChange={(e) => setNote(e.target.value)} />
                <button className="btn btn-primary w-full" onClick={() => register(kid)}>Registrar pago de {mxn(picked.reduce((s, e) => s + e.amount, 0))}</button>
              </div>
            )}
            {mine.length > 0 && (
              <Card className="mt-3 py-1">
                <p className="pt-3 text-xs font-semibold text-mute">Pagos registrados</p>
                {mine.map((p) => (
                  <div key={p.id} className="row text-sm">
                    <div>
                      <p className="num font-semibold">{mxn(p.amount)} <span className="font-normal text-mute">· {p.expense_ids.length} compra(s)</span></p>
                      <p className={`text-xs ${STATUS[p.status][1]}`}>{STATUS[p.status][0]} · {fmtDate(p.created_at.slice(0, 10))}{p.note ? ` · ${p.note}` : ""}</p>
                    </div>
                    {p.status === "pending" && <button aria-label="Cancelar" className="text-mute" onClick={() => cancel(p.id)}><X size={16} /></button>}
                  </div>
                ))}
              </Card>
            )}
          </div>
        );
      })}

      {view && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/85 p-4" onClick={() => setView(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={view} alt="Ticket" className="max-h-full max-w-full rounded-xl" />
        </div>
      )}
    </>
  );
}
