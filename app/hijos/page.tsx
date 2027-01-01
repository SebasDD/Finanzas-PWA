"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, RefreshCw, Users, X } from "lucide-react";
import { Badge, Card, Empty, Lightbox, PageHeader, PageShell, SectionTitle } from "@/components/ui";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { fmtDate, mxn } from "@/lib/format";

interface Kid {
  user_id: string;
  email: string;
}
interface Exp {
  id: string;
  user_id: string;
  concept: string;
  amount: number;
  date: string;
  receipt_url: string | null;
  reimbursed: boolean;
}
interface Pay {
  id: string;
  child_id: string;
  expense_ids: string[];
  amount: number;
  note: string | null;
  status: "pending" | "confirmed" | "rejected";
  created_at: string;
}

const STATUS = {
  pending: ["Por confirmar", "warn"],
  confirmed: ["Confirmado", "positive"],
  rejected: ["Rechazado", "negative"],
} as const;

export default function Hijos() {
  const { db, userId } = useStore();
  const profile = db.profile;
  const [kids, setKids] = useState<Kid[]>([]);
  const [exps, setExps] = useState<Exp[]>([]);
  const [pays, setPays] = useState<Pay[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    setLoading(true);
    try {
      const [k, e, p] = await Promise.all([
        supabase.from("profiles").select("user_id,email").eq("parent_id", userId),
        supabase
          .from("expenses")
          .select("id,user_id,concept,amount,date,receipt_url,reimbursed")
          .eq("for_parents", true)
          .neq("user_id", userId)
          .order("date", { ascending: false }),
        supabase.from("parent_payments").select("*").eq("parent_id", userId).order("created_at", { ascending: false }),
      ]);
      const error = k.error || e.error || p.error;
      if (error) {
        setErr(error.message);
        return;
      }
      setErr(null);
      setKids((k.data ?? []) as Kid[]);
      setExps(((e.data ?? []) as Exp[]).map((x) => ({ ...x, amount: Number(x.amount) })));
      setPays(((p.data ?? []) as Pay[]).map((x) => ({ ...x, amount: Number(x.amount) })));
      setUpdatedAt(new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  // Refresco automático: Supabase Realtime + al volver a la app + respaldo periódico
  useEffect(() => {
    const sb = supabase;
    if (!sb || !userId) return;
    const channel = sb
      .channel(`hijos-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "parent_payments" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => load())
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
  }, [userId, load]);

  if (!supabase) {
    return (
      <PageShell>
        <PageHeader title="Hijos" sub="Cuenta familiar" />
        <Card>
          <Empty icon={<Users size={20} aria-hidden="true" />} text="Esta sección requiere conexión a Supabase." />
        </Card>
      </PageShell>
    );
  }

  const inPending = new Set(pays.filter((p) => p.status === "pending").flatMap((p) => p.expense_ids));
  const owedOf = (kid: string) => exps.filter((e) => e.user_id === kid && !e.reimbursed && !inPending.has(e.id));
  const totalOwed = kids.reduce((s, k) => s + owedOf(k.user_id).reduce((a, e) => a + e.amount, 0), 0);

  const register = async (kid: Kid) => {
    const list = owedOf(kid.user_id).filter((e) => sel.includes(e.id));
    if (!list.length) return;
    const { error } = await supabase!.from("parent_payments").insert({
      child_id: kid.user_id,
      expense_ids: list.map((e) => e.id),
      amount: list.reduce((s, e) => s + e.amount, 0),
      note: note.trim() || null,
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
    <PageShell>
      <PageHeader
        title="Hijos"
        sub={updatedAt ? `Actualizado ${updatedAt}` : "Saldos por liquidar"}
        right={
          <button
            type="button"
            aria-label="Actualizar gastos de hijos"
            aria-busy={loading}
            disabled={loading}
            onClick={load}
            className="btn btn-ghost !rounded-full !px-3.5"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-accent" : ""} aria-hidden="true" />
            <span className="text-xs font-semibold">{loading ? "Actualizando…" : "Actualizar"}</span>
          </button>
        }
      />

      <section
        aria-label="Total que debes a tus hijos"
        className="relative overflow-hidden rounded-[1.85rem] bg-surface p-5"
        style={{
          border: "1px solid var(--glass-border)",
          backgroundImage: "radial-gradient(110% 85% at 0% 0%, rgba(244, 63, 94, 0.14) 0%, transparent 60%)",
          boxShadow: "var(--card-shadow), inset 0 1px 0 var(--glass-highlight)",
        }}
      >
        <p className="text-[13px] font-medium text-mute">Total pendiente por pagar</p>
        <p className="num mt-2 text-[36px] font-extrabold leading-none tracking-tight text-ink">{mxn(totalOwed)}</p>
        <p className="mt-2.5 text-xs text-mute">Sin contar pagos que ya registraste y están en espera de confirmación.</p>
      </section>

      <Card className="mt-3">
        <p className="text-xs font-medium text-mute">Tu código de vinculación familiar</p>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className="num font-mono text-[28px] font-bold tracking-[0.2em] text-ink">
            {profile?.linkCode ?? "——"}
          </p>
          <button
            type="button"
            className="btn btn-ghost !rounded-full !px-3.5"
            onClick={() => {
              navigator.clipboard?.writeText(profile?.linkCode ?? "");
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check size={15} className="text-emerald-500" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
        <p className="mt-2 text-xs text-mute">Tu hijo lo ingresa en su pestaña Papás para vincularse.</p>
      </Card>

      {err && (
        <p role="alert" className="mt-3 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs font-medium text-rose-500">
          {err}
        </p>
      )}
      {kids.length === 0 && (
        <Card className="mt-3">
          <Empty icon={<Users size={20} aria-hidden="true" />} text="Aún no tienes hijos vinculados a tu cuenta." />
        </Card>
      )}

      {kids.map((kid) => {
        const owed = owedOf(kid.user_id);
        const picked = owed.filter((e) => sel.includes(e.id));
        const mine = pays.filter((p) => p.child_id === kid.user_id);
        return (
          <div key={kid.user_id}>
            <SectionTitle>{kid.email}</SectionTitle>
            <Card className="!py-1">
              {owed.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-mute">
                  <CheckCircle2 size={18} className="text-emerald-500" aria-hidden="true" />
                  <span>Sin saldo pendiente</span>
                </div>
              ) : (
                owed.map((e) => (
                  <div key={e.id} className="row !items-start">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <label className="flex h-11 w-9 -ml-1.5 shrink-0 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Seleccionar ${e.concept}`}
                          className="h-5 w-5 accent-blue-500"
                          checked={sel.includes(e.id)}
                          onChange={() =>
                            setSel((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]))
                          }
                        />
                      </label>
                      {e.receipt_url && (
                        <button
                          type="button"
                          onClick={() => setView(e.receipt_url)}
                          aria-label={`Ver comprobante de ${e.concept}`}
                          className="shrink-0 overflow-hidden rounded-xl border border-line/80 bg-surface2 transition-transform active:scale-95"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={e.receipt_url} alt={`Ticket de ${e.concept}`} width={48} height={48} className="h-12 w-12 object-cover" />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-ink">{e.concept}</p>
                        <p className="text-xs text-mute">{fmtDate(e.date)}</p>
                        {e.receipt_url && (
                          <button
                            type="button"
                            onClick={() => setView(e.receipt_url)}
                            className="mt-1 text-xs font-semibold text-accent"
                          >
                            Ver ticket
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="num shrink-0 text-[15px] font-bold text-ink">{mxn(e.amount)}</p>
                  </div>
                ))
              )}
            </Card>
            {picked.length > 0 && (
              <div className="mt-2.5 space-y-2">
                <input
                  aria-label="Nota del pago"
                  autoComplete="off"
                  className="input"
                  placeholder="Nota opcional: transferencia, efectivo…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <button type="button" className="btn btn-primary w-full py-3.5" onClick={() => register(kid)}>
                  Registrar pago de {mxn(picked.reduce((s, e) => s + e.amount, 0))}
                </button>
              </div>
            )}
            {mine.length > 0 && (
              <Card className="mt-3 !py-1">
                <p className="pb-1 pt-3 text-xs font-semibold text-mute">Pagos registrados</p>
                {mine.map((p) => (
                  <div key={p.id} className="row text-sm">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="num font-semibold text-ink">{mxn(p.amount)}</p>
                        <Badge tone={STATUS[p.status][1]} className="!px-2 !py-0">
                          {STATUS[p.status][0]}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-mute">
                        {p.expense_ids.length} compra(s) — {fmtDate(p.created_at.slice(0, 10))}
                        {p.note ? ` (${p.note})` : ""}
                      </p>
                    </div>
                    {p.status === "pending" && (
                      <button
                        type="button"
                        aria-label="Cancelar pago registrado"
                        className="grid h-11 w-11 -mr-2 shrink-0 place-items-center rounded-xl text-mute hover:text-rose-500"
                        onClick={() => cancel(p.id)}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </Card>
            )}
          </div>
        );
      })}

      <Lightbox src={view} alt="Comprobante de compra" onClose={() => setView(null)} />
    </PageShell>
  );
}
