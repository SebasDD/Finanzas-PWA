"use client";
import Link from "next/link";
import { Bar, CartesianGrid, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, CalendarDays, FileText } from "lucide-react";
import { Card, PageHeader, SectionTitle, ThemeToggle } from "@/components/ui";
import { useStore } from "@/lib/store";
import { cardStatus, cashflow, netWorth, nextPayday, ownExpensesInMonth, incomeInMonth, pendingParents } from "@/lib/finance";
import { fmtDate, mxn, monthLabel, today, ym } from "@/lib/format";

export default function Home() {
  const { db, resetDemo, cloud, userEmail, signOut } = useStore();
  const nw = netWorth(db);
  const key = ym(today());
  const income = incomeInMonth(db, key);
  const spent = ownExpensesInMonth(db, key);
  const pending = pendingParents(db).reduce((s, e) => s + e.amount, 0);
  const statuses = db.cards.map((c) => ({ c, st: cardStatus(db, c) }));
  const cardDebt = nw.debt;
  const upcoming = statuses.filter((x) => x.st.statement > 0).sort((a, b) => a.st.due.getTime() - b.st.due.getTime());
  const paydays = db.recurring.map((r) => ({ r, d: nextPayday(r) })).sort((a, b) => a.d.getTime() - b.d.getTime());
  const data = cashflow(db, 6).map((x) => ({ ...x, mes: monthLabel(x.key) }));

  return (
    <>
      <PageHeader title="Inicio" sub={monthLabel(key, true)} right={<><Link href="/exportar" aria-label="Exportar" className="grid h-10 w-10 place-items-center rounded-full border border-line/70 bg-surface"><FileText size={18} /></Link><ThemeToggle /></>} />

      {db.accounts.length === 0 && (
        <Link href="/cuentas" className="mb-3 block rounded-3xl border border-dashed border-accent/60 bg-accent/10 p-4 text-sm">
          <b>👋 Empieza aquí:</b> crea tu primera cuenta (efectivo, débito o ahorro) para comenzar a registrar movimientos.
        </Link>
      )}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10" />
        <p className="text-sm opacity-80">Patrimonio neto</p>
        <p className="num mt-1 text-4xl font-bold">{mxn(nw.total)}</p>
        <div className="num mt-5 grid grid-cols-3 gap-2 text-xs">
          <div><p className="opacity-70">Cuentas</p><p className="text-sm font-semibold">{mxn(nw.liquid, 0)}</p></div>
          <div><p className="opacity-70">Inversiones</p><p className="text-sm font-semibold">{mxn(nw.investments, 0)}</p></div>
          <div><p className="opacity-70">Deuda tarjetas</p><p className="text-sm font-semibold">−{mxn(nw.debt, 0)}</p></div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat label="Ingresos del mes" v={income} tone="text-emerald-500" />
        <Stat label="Gastos propios" v={spent} />
        <Stat label="Deuda en tarjetas" v={cardDebt} tone="text-rose-500" href="/tarjetas" />
        {db.profile?.role === "parent" ? <Stat label="Lo que debo a mis hijos" v={-1} href="/hijos" tone="text-amber-500" /> : <Stat label="Por cobrar a papás" v={pending} tone="text-amber-500" href="/papas" />}
      </div>

      <SectionTitle>Flujo de efectivo</SectionTitle>
      <Card>
        <div className="h-48">
          <ResponsiveContainer>
            <BarChart data={data} barGap={4}>
              <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fill: "rgb(var(--mute))", fontSize: 11 }} />
              <YAxis hide />
              <Tooltip cursor={{ fill: "rgb(var(--surface2))" }} formatter={(v) => mxn(Number(v), 0)} contentStyle={{ background: "rgb(var(--surface))", border: "1px solid rgb(var(--line))", borderRadius: 12 }} />
              <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex justify-center gap-4 text-xs text-mute">
          <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Ingresos</span>
          <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-500" />Gastos propios</span>
        </div>
      </Card>

      <SectionTitle right={<Link href="/tarjetas" className="text-sm text-accent">Ver todo</Link>}>Próximos pagos</SectionTitle>
      <Card className="py-1">
        {upcoming.length === 0 && <p className="py-5 text-center text-sm text-mute">Sin pagos pendientes 🎉</p>}
        {upcoming.map(({ c, st }) => {
          const urgent = st.overdue || st.daysToDue <= 5;
          return (
            <div key={c.id} className="row">
              <div className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-xl" style={{ background: c.color }} />
                <div>
                  <p className="text-sm font-semibold">{c.bank} {c.name}</p>
                  <p className={`flex items-center gap-1 text-xs ${urgent ? "font-semibold text-amber-500" : "text-mute"}`}>
                    {urgent && <AlertTriangle size={12} />}
                    {st.overdue ? "Vencido" : st.daysToDue === 0 ? "Vence hoy" : `Vence ${fmtDate(st.due)} · en ${st.daysToDue} d`}
                  </p>
                </div>
              </div>
              <p className="num font-semibold">{mxn(st.statement)}</p>
            </div>
          );
        })}
      </Card>

      {paydays.length > 0 && (
        <>
          <SectionTitle>Próximos cobros</SectionTitle>
          <Card className="py-1">
            {paydays.map(({ r, d }) => (
              <div key={r.id} className="row">
                <div className="flex items-center gap-3">
                  <CalendarDays size={20} className="text-accent" />
                  <div><p className="text-sm font-semibold">{r.name}</p><p className="text-xs text-mute">{fmtDate(d)} · {r.auto ? "automático" : "recordatorio"}</p></div>
                </div>
                <p className="num font-semibold text-emerald-500">+{mxn(r.amount, 0)}</p>
              </div>
            ))}
          </Card>
        </>
      )}

      {cloud ? (
        <div className="mt-8 text-center text-xs text-mute">
          {userEmail}
          <button onClick={() => confirm("¿Cerrar sesión?") && signOut()} className="mx-auto mt-1 block underline">Cerrar sesión</button>
        </div>
      ) : (
        <button onClick={() => confirm("¿Restaurar datos de ejemplo? Se perderán tus cambios.") && resetDemo()} className="mx-auto mt-8 block text-xs text-mute underline">Restaurar datos de ejemplo</button>
      )}
    </>
  );
}

function Stat({ label, v, tone = "", href }: { label: string; v: number; tone?: string; href?: string }) {
  const body = (
    <Card className="!p-4">
      <p className="text-xs text-mute">{label}</p>
      <p className={`num mt-1 text-xl font-bold ${tone}`}>{v < 0 ? "Ver →" : mxn(v, 0)}</p>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
