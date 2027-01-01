"use client";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileText,
  HeartHandshake,
  LogOut,
  RotateCcw,
  Users,
  Wallet,
} from "lucide-react";
import { Badge, Card, PageHeader, PageShell, SectionTitle, ThemeToggle } from "@/components/ui";
import { useStore } from "@/lib/store";
import { cardStatus, cashflow, incomeInMonth, netWorth, nextPayday, ownExpensesInMonth, pendingParents } from "@/lib/finance";
import { fmtDate, monthLabel, mxn, today, ym } from "@/lib/format";

export default function Home() {
  const { db, resetDemo, cloud, userEmail, signOut } = useStore();
  const nw = netWorth(db);
  const key = ym(today());
  const income = incomeInMonth(db, key);
  const spent = ownExpensesInMonth(db, key);
  const netMonth = income - spent;
  const pending = pendingParents(db).reduce((s, e) => s + e.amount, 0);
  const statuses = db.cards.map((c) => ({ c, st: cardStatus(db, c) }));
  const cardDebt = nw.debt;
  const upcoming = statuses.filter((x) => x.st.statement > 0).sort((a, b) => a.st.due.getTime() - b.st.due.getTime());
  const paydays = db.recurring.map((r) => ({ r, d: nextPayday(r) })).sort((a, b) => a.d.getTime() - b.d.getTime());
  const data = cashflow(db, 6).map((x) => ({ ...x, mes: monthLabel(x.key) }));

  return (
    <PageShell>
      <PageHeader
        title="Inicio"
        sub={monthLabel(key, true)}
        right={
          <>
            <Link href="/exportar" aria-label="Exportar reporte" className="icon-btn">
              <FileText size={18} aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </>
        }
      />

      {db.accounts.length === 0 && (
        <Link
          href="/cuentas"
          className="mb-3.5 flex items-center gap-3 rounded-3xl border border-dashed border-accent/45 bg-accent/10 p-4 text-sm transition-colors hover:bg-accent/15 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent text-white">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">Crea tu primera cuenta</p>
            <p className="text-xs text-mute">Agrega efectivo, débito o ahorro para empezar a registrar movimientos.</p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-accent" aria-hidden="true" />
        </Link>
      )}

      {/* Hero Patrimonio Neto propio (separado de lo por cobrar a papás) */}
      <section
        aria-label="Patrimonio neto"
        className="relative overflow-hidden rounded-[1.85rem] bg-surface p-5"
        style={{
          border: "1px solid var(--glass-border)",
          backgroundImage:
            "radial-gradient(110% 85% at 0% 0%, rgb(var(--accent) / 0.14) 0%, transparent 58%)",
          boxShadow: "var(--card-shadow), inset 0 1px 0 var(--glass-highlight)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-mute">Patrimonio neto propio</p>
          <Badge tone={netMonth >= 0 ? "positive" : "negative"}>
            {netMonth >= 0 ? "+" : "−"}
            {mxn(Math.abs(netMonth), 0)} este mes
          </Badge>
        </div>

        <p className="num mt-2 text-[36px] font-extrabold leading-none tracking-tight text-ink">
          {mxn(nw.total)}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line/60 pt-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-mute">Cuentas</p>
            <p className="num mt-0.5 truncate text-[14px] font-semibold text-ink">{mxn(nw.liquid, 0)}</p>
          </div>
          <div className="min-w-0 border-x border-line/60 px-2">
            <p className="text-[11px] font-medium text-mute">Inversiones</p>
            <p className="num mt-0.5 truncate text-[14px] font-semibold text-ink">{mxn(nw.investments, 0)}</p>
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[11px] font-medium text-mute">Deuda propia</p>
            <p className="num mt-0.5 truncate text-[14px] font-semibold text-rose-500">−{mxn(nw.ownDebt, 0)}</p>
          </div>
        </div>
      </section>

      {/* Bloque separado: Por cobrar a papás (no mezclado con el patrimonio neto) */}
      {db.profile?.role !== "parent" && nw.parentsPending > 0 && (
        <Link
          href="/papas"
          className="mt-3 flex items-center justify-between gap-3 rounded-[1.5rem] bg-surface px-4 py-3.5 transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          style={{
            border: "1px solid rgba(245, 158, 11, 0.28)",
            backgroundImage: "radial-gradient(90% 100% at 0% 50%, rgba(245, 158, 11, 0.1) 0%, transparent 60%)",
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-500">
              <HeartHandshake size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[13px] font-semibold text-ink">Por cobrar a papás</p>
                <Badge tone="warn" className="!px-2 !py-0 !text-[10px]">
                  Aparte del patrimonio
                </Badge>
              </div>
              <p className="num mt-0.5 truncate text-[11px] text-mute">
                {nw.parentsCardDebt > 0
                  ? `Incluido en tarjetas (${mxn(nw.debt, 0)} total)`
                  : "Pendiente de reembolso"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <p className="num text-[16px] font-bold text-amber-500">{mxn(nw.parentsPending)}</p>
            <ChevronRight size={15} className="text-mute" aria-hidden="true" />
          </div>
        </Link>
      )}

      {/* Resumen mensual 2x2 */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat
          label="Ingresos del mes"
          value={mxn(income, 0)}
          tone="text-emerald-500"
          icon={<ArrowDownLeft size={16} aria-hidden="true" />}
          iconTone="bg-emerald-500/12 text-emerald-500"
        />
        <Stat
          label="Gastos propios"
          value={mxn(spent, 0)}
          tone="text-ink"
          icon={<ArrowUpRight size={16} aria-hidden="true" />}
          iconTone="bg-surface2 text-mute"
        />
        <Stat
          label="Deuda tarjetas"
          value={mxn(cardDebt, 0)}
          tone="text-rose-500"
          href="/tarjetas"
          icon={<CreditCard size={16} aria-hidden="true" />}
          iconTone="bg-rose-500/12 text-rose-500"
        />
        {db.profile?.role === "parent" ? (
          <Stat
            label="Deuda a hijos"
            value="Ver detalle"
            tone="text-amber-500"
            href="/hijos"
            icon={<Users size={16} aria-hidden="true" />}
            iconTone="bg-amber-500/14 text-amber-500"
          />
        ) : (
          <Stat
            label="Por cobrar papás"
            value={mxn(pending, 0)}
            tone="text-amber-500"
            href="/papas"
            icon={<HeartHandshake size={16} aria-hidden="true" />}
            iconTone="bg-amber-500/14 text-amber-500"
          />
        )}
      </div>

      {/* Flujo de efectivo */}
      <SectionTitle
        right={
          <div className="flex items-center gap-3 text-[11px] font-medium text-mute">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Ingresos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
              Gastos
            </span>
          </div>
        }
      >
        Flujo de efectivo
      </SectionTitle>
      <Card className="!p-4">
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={4} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgb(var(--line))" strokeOpacity={0.65} />
              <XAxis
                dataKey="mes"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "rgb(var(--mute))", fontSize: 11, fontWeight: 500 }}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "rgb(var(--surface2))", opacity: 0.65, radius: 8 }}
                formatter={(v) => mxn(Number(v), 0)}
                contentStyle={{
                  background: "rgb(var(--surface))",
                  border: "1px solid var(--glass-border)",
                  borderRadius: 14,
                  fontSize: 12,
                  boxShadow: "0 12px 28px -8px rgba(0,0,0,0.35)",
                }}
                labelStyle={{ fontWeight: 600, marginBottom: 4, textTransform: "capitalize" }}
              />
              <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[6, 6, 2, 2]} maxBarSize={16} />
              <Bar dataKey="gastos" name="Gastos propios" fill="#f43f5e" radius={[6, 6, 2, 2]} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Próximos pagos de tarjetas */}
      <SectionTitle
        right={
          <Link
            href="/tarjetas"
            className="inline-flex min-h-[44px] items-center gap-0.5 text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
          >
            Ver tarjetas
            <ChevronRight size={15} aria-hidden="true" />
          </Link>
        }
      >
        Próximos pagos
      </SectionTitle>
      <Card className="!py-1">
        {upcoming.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-mute">
            <CheckCircle2 size={18} className="text-emerald-500" aria-hidden="true" />
            <span>Sin pagos pendientes al corte</span>
          </div>
        ) : (
          upcoming.map(({ c, st }) => {
            const urgent = st.overdue || st.daysToDue <= 5;
            return (
              <Link
                key={c.id}
                href="/tarjetas"
                className="row group transition-opacity active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="relative grid h-10 w-12 shrink-0 place-items-center overflow-hidden rounded-xl text-[10px] font-mono font-semibold text-white shadow-sm"
                    style={{
                      background: `linear-gradient(135deg, ${c.color}, ${c.color}bb 60%, #101218)`,
                    }}
                  >
                    {c.last4}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink">
                      {c.name.toLowerCase().startsWith(c.bank.toLowerCase()) ? c.name : `${c.bank} ${c.name}`}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {urgent ? (
                        <Badge tone={st.overdue ? "negative" : "warn"} className="!px-2 !py-0">
                          <AlertTriangle size={11} aria-hidden="true" />
                          {st.overdue
                            ? "Vencido"
                            : st.daysToDue === 0
                              ? "Vence hoy"
                              : `En ${st.daysToDue} d`}
                        </Badge>
                      ) : (
                        <span className="text-xs text-mute">
                          Vence {fmtDate(st.due)} ({st.daysToDue} d)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="num text-[15px] font-bold text-ink">{mxn(st.statement)}</p>
                  <p className="text-[11px] text-mute">Al corte</p>
                </div>
              </Link>
            );
          })
        )}
      </Card>

      {/* Próximos cobros recurrentes */}
      {paydays.length > 0 && (
        <>
          <SectionTitle
            right={
              <Link
                href="/cuentas"
                className="inline-flex min-h-[44px] items-center gap-0.5 text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
              >
                Ingresos
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            }
          >
            Próximos cobros
          </SectionTitle>
          <Card className="!py-1">
            {paydays.map(({ r, d }) => (
              <div key={r.id} className="row">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-500">
                    <CalendarClock size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink">{r.name}</p>
                    <p className="truncate text-xs text-mute">
                      {fmtDate(d)} — {r.auto ? "Automático" : "Recordatorio"}
                    </p>
                  </div>
                </div>
                <p className="num shrink-0 text-[15px] font-bold text-emerald-500">+{mxn(r.amount, 0)}</p>
              </div>
            ))}
          </Card>
        </>
      )}

      {/* Pie de cuenta / sesión */}
      <footer className="mt-8 flex flex-col items-center gap-1 text-center">
        {cloud ? (
          <>
            <p className="max-w-full truncate text-xs text-mute">{userEmail}</p>
            <button
              type="button"
              onClick={() => confirm("¿Cerrar sesión?") && signOut()}
              className="inline-flex min-h-[44px] items-center gap-1.5 px-4 text-xs font-medium text-mute transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-xl"
            >
              <LogOut size={14} aria-hidden="true" />
              Cerrar sesión
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => confirm("¿Restaurar datos de ejemplo? Se perderán tus cambios.") && resetDemo()}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-4 text-xs font-medium text-mute transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-xl"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Restaurar datos de ejemplo
          </button>
        )}
      </footer>
    </PageShell>
  );
}

function Stat({
  label,
  value,
  tone = "text-ink",
  href,
  icon,
  iconTone,
}: {
  label: string;
  value: string;
  tone?: string;
  href?: string;
  icon: React.ReactNode;
  iconTone: string;
}) {
  const inner = (
    <div className="card flex h-full flex-col justify-between !p-3.5 transition-transform duration-150 group-active:scale-[0.98]">
      <div className="flex items-center justify-between gap-2">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${iconTone}`}>{icon}</span>
        {href && <ChevronRight size={15} className="text-mute/70" aria-hidden="true" />}
      </div>
      <div className="mt-3 min-w-0">
        <p className="truncate text-[12px] font-medium text-mute">{label}</p>
        <p className={`num mt-0.5 truncate text-[19px] font-bold tracking-tight ${tone}`}>{value}</p>
      </div>
    </div>
  );
  return href ? (
    <Link
      href={href}
      className="group block rounded-[1.5rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
    >
      {inner}
    </Link>
  ) : (
    inner
  );
}
