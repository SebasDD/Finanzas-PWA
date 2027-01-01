"use client";
import { useState } from "react";
import { AlertTriangle, CalendarClock, CreditCard, Heart, Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Bar as Progress, Card, Empty, PageHeader, PageShell, SectionTitle, Select, Sheet } from "@/components/ui";
import { CreditCardView } from "@/components/CreditCardView";
import { useStore } from "@/lib/store";
import { cardStatus, msiInfo, msiProjection } from "@/lib/finance";
import { CARD_COLORS, fmtDate, monthLabel, mxn } from "@/lib/format";

export default function Tarjetas() {
  const { db, deleteCard, deleteExpense } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"card" | "pay" | null>(null);
  const card = db.cards.find((c) => c.id === (sel ?? db.cards[0]?.id));
  const st = card ? cardStatus(db, card) : null;
  const msi = db.expenses
    .filter((e) => e.msiMonths && (!card || e.cardId === card.id))
    .filter((e) => !msiInfo(e).done)
    .sort((a, b) => b.date.localeCompare(a.date));
  const proj = msiProjection(db, 12);
  const projData = proj.map((p) => ({ ...p, mes: monthLabel(p.key) }));
  const recent = card
    ? db.expenses
        .filter((e) => e.cardId === card.id)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 8)
    : [];

  return (
    <PageShell>
      <PageHeader
        title="Tarjetas"
        sub="Crédito y MSI"
        right={
          <button
            type="button"
            onClick={() => setSheet("card")}
            className="btn btn-ghost !rounded-full !px-3.5"
          >
            <Plus size={15} aria-hidden="true" />
            Tarjeta
          </button>
        }
      />

      {db.cards.length === 0 ? (
        <Card>
          <Empty
            icon={<CreditCard size={20} aria-hidden="true" />}
            text="Agrega tu primera tarjeta de crédito para controlar fechas de corte, pagos y MSI."
          />
        </Card>
      ) : (
        <div className="space-y-3.5">
          {db.cards.map((c) => (
            <CreditCardView
              key={c.id}
              card={c}
              st={cardStatus(db, c)}
              selected={c.id === card?.id}
              onClick={() => setSel(c.id)}
            />
          ))}
        </div>
      )}

      {card && st && (
        <>
          <SectionTitle
            right={
              <span className="font-mono text-xs text-mute">•••• {card.last4}</span>
            }
          >
            {card.name.toLowerCase().startsWith(card.bank.toLowerCase()) ? card.name : `${card.bank} ${card.name}`}
          </SectionTitle>
          <Card className="!p-4">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              <Info l="Límite de crédito" v={mxn(card.limit, 0)} />
              <Info l="Saldo utilizado" v={mxn(st.used)} />
              <Info l="Crédito disponible" v={mxn(st.available)} tone="text-emerald-500" />
              <Info l="Monto al corte" v={mxn(st.statement)} tone={st.statement > 0 ? "text-ink" : "text-mute"} />
              <Info l="Próximo corte" v={fmtDate(st.nextCut)} />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-mute">Fecha límite</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <p className="num text-[14px] font-semibold text-ink">{fmtDate(st.due)}</p>
                  {st.overdue && (
                    <Badge tone="negative" className="!px-1.5 !py-0">
                      <AlertTriangle size={10} aria-hidden="true" />
                      Vencido
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2 border-t border-line/60 pt-4">
              <button
                type="button"
                className="btn btn-primary flex-1"
                onClick={() => setSheet("pay")}
              >
                Registrar pago
              </button>
              <button
                type="button"
                aria-label={`Eliminar tarjeta ${card.bank} ${card.name}`}
                className="btn btn-ghost !w-11 !px-0 text-mute hover:text-rose-500"
                onClick={() => {
                  if (confirm("¿Eliminar tarjeta y sus cargos?")) {
                    deleteCard(card.id);
                    setSel(null);
                  }
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </Card>

          {/* Compras a MSI */}
          <SectionTitle
            right={
              msi.length > 0 ? (
                <Badge tone="accent">
                  {msi.length} activo{msi.length === 1 ? "" : "s"}
                </Badge>
              ) : undefined
            }
          >
            Meses sin intereses
          </SectionTitle>
          <div className="space-y-2.5">
            {msi.length === 0 ? (
              <Card>
                <Empty
                  icon={<CalendarClock size={18} aria-hidden="true" />}
                  text="Sin compras a MSI activas en esta tarjeta."
                />
              </Card>
            ) : (
              msi.map((e) => {
                const m = msiInfo(e);
                return (
                  <Card key={e.id} className="!p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[15px] font-semibold text-ink">{e.concept}</p>
                          {e.forParents && (
                            <Badge tone="warn" className="shrink-0 !px-1.5 !py-0">
                              <Heart size={10} aria-hidden="true" />
                              Papás
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-mute">
                          Total {mxn(e.amount, 0)} — inicio {fmtDate(e.date)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="num text-[16px] font-bold text-ink">{mxn(m.monthly)}</p>
                        <p className="text-[11px] text-mute">al mes</p>
                      </div>
                    </div>

                    <div className="mt-3.5">
                      <Progress value={m.paid / m.months} />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                      <Badge tone="neutral" className="!px-2 !py-0.5">
                        Mes {m.current} de {m.months}
                      </Badge>
                      <span className="num font-medium text-mute">
                        Restante <strong className="text-ink">{mxn(m.remaining)}</strong>
                      </span>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Proyección mensual de MSI */}
      <SectionTitle>Proyección mensual de MSI</SectionTitle>
      <Card className="!p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-mute">Todas las tarjetas — próximos 12 meses</p>
          {proj[0] && (
            <Badge tone="accent" className="shrink-0 whitespace-nowrap">
              Este mes {mxn(proj[0].total, 0)}
            </Badge>
          )}
        </div>
        <div className="mt-3 h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={projData} margin={{ top: 8, right: 2, left: 2, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgb(var(--line))" strokeOpacity={0.65} />
              <XAxis
                dataKey="mes"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "rgb(var(--mute))", fontSize: 10, fontWeight: 500 }}
                interval={1}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "rgb(var(--surface2))", opacity: 0.65, radius: 6 }}
                formatter={(v) => mxn(Number(v), 0)}
                contentStyle={{
                  background: "rgb(var(--surface))",
                  border: "1px solid var(--glass-border)",
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="total" name="Mensualidades MSI" fill="rgb(var(--accent))" radius={[6, 6, 2, 2]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 border-t border-line/60 pt-1">
          {proj.slice(0, 6).map((p) => (
            <div key={p.key} className="row !py-2.5 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-medium text-ink first-letter:uppercase">{monthLabel(p.key, true)}</span>
                {p.items.length > 0 && (
                  <span className="shrink-0 text-[11px] text-mute">
                    ({p.items.length})
                  </span>
                )}
              </div>
              <span className={`num shrink-0 font-semibold ${p.total > 0 ? "text-ink" : "text-mute"}`}>
                {mxn(p.total)}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Últimos cargos */}
      {card && (
        <>
          <SectionTitle>Últimos cargos</SectionTitle>
          <Card className="!py-1">
            {recent.length === 0 ? (
              <Empty text="Sin cargos registrados en esta tarjeta." />
            ) : (
              recent.map((e) => (
                <div key={e.id} className="row">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[14px] font-semibold text-ink">{e.concept}</p>
                      {e.forParents && (
                        <Badge tone="warn" className="!px-1.5 !py-0">
                          <Heart size={10} aria-hidden="true" />
                          Papás
                        </Badge>
                      )}
                      {e.msiMonths && (
                        <Badge tone="accent" className="!px-1.5 !py-0">
                          {e.msiMonths} MSI
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-mute">
                      {fmtDate(e.date)} — {e.category}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <p className="num text-[14px] font-semibold text-ink">{mxn(e.amount)}</p>
                    <button
                      type="button"
                      aria-label={`Eliminar cargo ${e.concept}`}
                      className="grid h-11 w-11 -mr-2 place-items-center rounded-xl text-mute transition-colors hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                      onClick={() => confirm("¿Eliminar cargo?") && deleteExpense(e.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </Card>
        </>
      )}

      <Sheet open={sheet === "card"} onClose={() => setSheet(null)} title="Nueva tarjeta">
        <CardForm onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "pay" && !!card} onClose={() => setSheet(null)} title="Pagar tarjeta">
        {card && st && <PayForm cardId={card.id} suggested={st.statement} onDone={() => setSheet(null)} />}
      </Sheet>
    </PageShell>
  );
}

const Info = ({ l, v, tone = "text-ink" }: { l: string; v: string; tone?: string }) => (
  <div className="min-w-0">
    <p className="text-[11px] font-medium text-mute">{l}</p>
    <p className={`num mt-0.5 truncate text-[15px] font-semibold ${tone}`}>{v}</p>
  </div>
);

function CardForm({ onDone }: { onDone: () => void }) {
  const { addCard } = useStore();
  const [f, setF] = useState({ bank: "", name: "", last4: "", limit: "", cut: "15", due: "5", color: CARD_COLORS[0] });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const ok = f.bank && f.name && /^\d{4}$/.test(f.last4) && parseFloat(f.limit) > 0;
  return (
    <div>
      <label htmlFor="c-bank" className="label">
        Banco
      </label>
      <input id="c-bank" name="bank" autoComplete="off" className="input" value={f.bank} onChange={set("bank")} placeholder="Ej. BBVA…" />
      <label htmlFor="c-name" className="label">
        Nombre de la tarjeta
      </label>
      <input id="c-name" name="cardName" autoComplete="off" className="input" value={f.name} onChange={set("name")} placeholder="Ej. Azul…" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="c-last4" className="label">
            Últimos 4 dígitos
          </label>
          <input id="c-last4" name="last4" autoComplete="off" className="input num font-mono" inputMode="numeric" maxLength={4} placeholder="4521…" value={f.last4} onChange={set("last4")} />
        </div>
        <div>
          <label htmlFor="c-limit" className="label">
            Límite
          </label>
          <input id="c-limit" name="limit" autoComplete="off" className="input num" inputMode="decimal" placeholder="50000…" value={f.limit} onChange={set("limit")} />
        </div>
        <div>
          <label htmlFor="c-cut" className="label">
            Día de corte
          </label>
          <input id="c-cut" name="cutDay" className="input num" type="number" inputMode="numeric" min={1} max={31} value={f.cut} onChange={set("cut")} />
        </div>
        <div>
          <label htmlFor="c-due" className="label">
            Día límite de pago
          </label>
          <input id="c-due" name="dueDay" className="input num" type="number" inputMode="numeric" min={1} max={31} value={f.due} onChange={set("due")} />
        </div>
      </div>
      <p className="label">Color de la tarjeta</p>
      <div className="flex flex-wrap items-center gap-2.5">
        {CARD_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Color ${c}`}
            aria-pressed={f.color === c}
            onClick={() => setF({ ...f, color: c })}
            className={`h-11 w-11 rounded-full transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              f.color === c ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""
            }`}
            style={{ background: c }}
          />
        ))}
        <input
          type="color"
          value={f.color}
          onChange={set("color")}
          className="h-11 w-11 cursor-pointer rounded-full bg-transparent"
          aria-label="Color personalizado"
        />
      </div>
      <button
        type="button"
        disabled={!ok}
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        onClick={() => {
          addCard({
            bank: f.bank,
            name: f.name,
            last4: f.last4,
            limit: parseFloat(f.limit),
            cutDay: Math.min(31, Math.max(1, +f.cut || 1)),
            dueDay: Math.min(31, Math.max(1, +f.due || 1)),
            color: f.color,
          });
          onDone();
        }}
      >
        Guardar tarjeta
      </button>
    </div>
  );
}

function PayForm({ cardId, suggested, onDone }: { cardId: string; suggested: number; onDone: () => void }) {
  const { db, payCard } = useStore();
  const [acc, setAcc] = useState(db.accounts.find((a) => a.type !== "savings")?.id ?? db.accounts[0]?.id ?? "");
  const [amt, setAmt] = useState(suggested ? suggested.toFixed(2) : "");
  return (
    <div>
      <label htmlFor="pay-amt" className="label">
        Monto a pagar
      </label>
      <input
        id="pay-amt"
        name="payAmount"
        autoComplete="off"
        className="input num"
        inputMode="decimal"
        placeholder="0.00…"
        value={amt}
        onChange={(e) => setAmt(e.target.value)}
      />
      <label htmlFor="pay-acc" className="label">
        Pagar desde cuenta
      </label>
      <Select id="pay-acc" value={acc} onChange={setAcc}>
        {db.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} ({mxn(a.balance, 0)})
          </option>
        ))}
      </Select>
      <button
        type="button"
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        disabled={!(parseFloat(amt) > 0) || !acc}
        onClick={() => {
          payCard(cardId, acc, parseFloat(amt));
          onDone();
        }}
      >
        Confirmar pago
      </button>
    </div>
  );
}
