"use client";
import { useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  ChevronRight,
  CreditCard,
  Heart,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Badge,
  Bar as Progress,
  Card,
  Empty,
  Lightbox,
  PageHeader,
  PageShell,
  SectionTitle,
  Segmented,
  Select,
  Sheet,
} from "@/components/ui";
import { CreditCardView } from "@/components/CreditCardView";
import { useStore } from "@/lib/store";
import { cardStatus, dueAfter, lastCut, msiInfo, msiProjection, nextCut } from "@/lib/finance";
import { CARD_COLORS, fmtDate, monthLabel, mxn } from "@/lib/format";
import { Card as CardT } from "@/lib/types";

const GRACE_PRESETS = [
  { d: 10, l: "10 d" },
  { d: 15, l: "15 d · Nu" },
  { d: 20, l: "20 d · BBVA" },
  { d: 30, l: "30 d · Plata" },
];

const cardFullName = (c: CardT) =>
  c.name.toLowerCase().startsWith(c.bank.toLowerCase()) ? c.name : `${c.bank} ${c.name}`;

export default function Tarjetas() {
  const { db, deleteCard, deleteExpense } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"card" | "menu" | "expenses" | "edit" | "pay" | null>(null);
  const [receiptView, setReceiptView] = useState<string | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const card = db.cards.find((c) => c.id === (sel ?? db.cards[0]?.id));
  const st = card ? cardStatus(db, card) : null;
  const allCardExpenses = card
    ? db.expenses.filter((e) => e.cardId === card.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const msi = allCardExpenses.filter((e) => e.msiMonths && !msiInfo(e).done);
  const proj = msiProjection(db, 12);
  const projData = proj.map((p) => ({ ...p, mes: monthLabel(p.key) }));
  const recent = allCardExpenses.slice(0, 6);

  const focusCard = (id: string) => {
    setSel(id);
    const el = itemRefs.current[id];
    if (el) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  const openMenuFor = (id: string) => {
    focusCard(id);
    setSheet("menu");
  };

  const onCarouselScroll = () => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const track = trackRef.current;
      if (!track || db.cards.length < 2) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      let bestId = db.cards[0].id;
      let bestDist = Infinity;
      for (const c of db.cards) {
        const el = itemRefs.current[c.id];
        if (!el) continue;
        const elCenter = el.offsetLeft + el.offsetWidth / 2;
        const d = Math.abs(elCenter - center);
        if (d < bestDist) {
          bestDist = d;
          bestId = c.id;
        }
      }
      setSel(bestId);
    }, 80);
  };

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
            text="Agrega tu primera tarjeta de crédito para controlar fechas de corte, plazos de pago y MSI."
          />
        </Card>
      ) : (
        <div>
          {/* Carrusel horizontal estilo Apple Wallet */}
          <div
            ref={trackRef}
            onScroll={onCarouselScroll}
            role="region"
            aria-label="Carrusel de tarjetas de crédito"
            className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 pt-1 no-scrollbar"
          >
            {db.cards.map((c) => (
              <div
                key={c.id}
                ref={(el) => {
                  itemRefs.current[c.id] = el;
                }}
                className={`shrink-0 snap-center ${db.cards.length === 1 ? "w-full" : "w-[88%]"}`}
              >
                <CreditCardView
                  card={c}
                  st={cardStatus(db, c)}
                  selected={c.id === card?.id}
                  onClick={() => focusCard(c.id)}
                  onMenu={() => openMenuFor(c.id)}
                />
              </div>
            ))}
          </div>

          {/* Indicadores táctiles del carrusel */}
          {db.cards.length > 1 && (
            <div className="mt-2 flex items-center justify-center gap-1.5" aria-label="Seleccionar tarjeta">
              {db.cards.map((c) => {
                const active = c.id === card?.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Ver ${cardFullName(c)}`}
                    aria-pressed={active}
                    onClick={() => focusCard(c.id)}
                    className="flex h-7 items-center px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-full"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                        active ? "w-6 bg-accent" : "w-1.5 bg-mute/40"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {card && st && (
        <>
          <SectionTitle
            right={
              <button
                type="button"
                onClick={() => setSheet("expenses")}
                className="inline-flex min-h-[44px] items-center gap-0.5 text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
              >
                Ver gastos ({allCardExpenses.length})
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            }
          >
            {cardFullName(card)}
          </SectionTitle>
          <Card className="!p-4">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              <Info l="Límite de crédito" v={mxn(card.limit, 0)} />
              <Info l="Saldo utilizado" v={mxn(st.used)} />
              <Info l="Crédito disponible" v={mxn(st.available)} tone="text-emerald-500" />
              <Info l="Monto al corte" v={mxn(st.statement)} tone={st.statement > 0 ? "text-ink" : "text-mute"} />
              <Info l={`Corte (día ${card.cutDay})`} v={`${fmtDate(st.nextCut)} · en ${st.daysToCut} d`} />
              <Info
                l="Plazo tras corte"
                v={st.graceDays === 30 ? "30 días (1 mes)" : `${st.graceDays} días`}
              />
              <Info l="Último corte" v={fmtDate(st.lastCut)} />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-mute">Fecha límite</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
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
              <button type="button" className="btn btn-primary flex-1" onClick={() => setSheet("pay")}>
                Registrar pago
              </button>
              <button
                type="button"
                aria-label={`Editar tarjeta ${card.name}`}
                className="btn btn-ghost !w-11 !px-0 text-mute hover:text-ink"
                onClick={() => setSheet("edit")}
              >
                <Pencil size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Eliminar tarjeta ${cardFullName(card)}`}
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
                {p.items.length > 0 && <span className="shrink-0 text-[11px] text-mute">({p.items.length})</span>}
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
          <SectionTitle
            right={
              allCardExpenses.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setSheet("expenses")}
                  className="inline-flex min-h-[44px] items-center gap-0.5 text-[13px] font-semibold text-accent"
                >
                  Ver todos
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              ) : undefined
            }
          >
            Últimos cargos
          </SectionTitle>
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

      {/* Menú de acciones de la tarjeta (tres puntitos •••) */}
      <Sheet
        open={sheet === "menu" && !!card}
        onClose={() => setSheet(null)}
        title={card ? `${cardFullName(card)} ••${card.last4}` : "Opciones"}
      >
        {card && st && (
          <div className="mt-2 space-y-2">
            <button
              type="button"
              onClick={() => setSheet("expenses")}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-3 text-left transition-colors hover:bg-surface2/80 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              style={{ border: "1px solid var(--glass-border)" }}
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
                  <Receipt size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-ink">Ver gastos de esta tarjeta</p>
                  <p className="num text-xs text-mute">
                    {allCardExpenses.length} cargo{allCardExpenses.length === 1 ? "" : "s"} · Usado {mxn(st.used, 0)}
                  </p>
                </div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-mute" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSheet("edit")}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-3 text-left transition-colors hover:bg-surface2/80 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              style={{ border: "1px solid var(--glass-border)" }}
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-ink">
                  <Pencil size={17} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-ink">Editar tarjeta</p>
                  <p className="text-xs text-mute">Límite, día de corte, plazo de pago y color</p>
                </div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-mute" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSheet("pay")}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl bg-surface2 px-4 py-3 text-left transition-colors hover:bg-surface2/80 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              style={{ border: "1px solid var(--glass-border)" }}
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Wallet size={17} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-ink">Registrar pago</p>
                  <p className="num text-xs text-mute">Al corte: {mxn(st.statement)}</p>
                </div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-mute" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (confirm(`¿Eliminar ${cardFullName(card)} y todos sus cargos?`)) {
                  deleteCard(card.id);
                  setSel(null);
                  setSheet(null);
                }
              }}
              className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-rose-500/10 px-4 py-3 text-left text-rose-500 transition-colors hover:bg-rose-500/15 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
              style={{ border: "1px solid rgba(244,63,94,0.22)" }}
            >
              <Trash2 size={17} aria-hidden="true" />
              <span className="text-[14px] font-semibold">Eliminar tarjeta</span>
            </button>
          </div>
        )}
      </Sheet>

      {/* Drawer completo de gastos de la tarjeta seleccionada */}
      <Sheet
        open={sheet === "expenses" && !!card}
        onClose={() => setSheet(null)}
        title={card ? `Gastos · ${cardFullName(card)}` : "Gastos"}
      >
        {card && (
          <CardExpensesDrawer
            card={card}
            onViewReceipt={(url) => setReceiptView(url)}
            onEditCard={() => setSheet("edit")}
          />
        )}
      </Sheet>

      <Sheet open={sheet === "card"} onClose={() => setSheet(null)} title="Nueva tarjeta">
        <CardForm onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "edit" && !!card} onClose={() => setSheet(null)} title="Editar tarjeta">
        {card && <CardForm initial={card} onDone={() => setSheet(null)} />}
      </Sheet>
      <Sheet open={sheet === "pay" && !!card} onClose={() => setSheet(null)} title="Pagar tarjeta">
        {card && st && <PayForm cardId={card.id} suggested={st.statement} onDone={() => setSheet(null)} />}
      </Sheet>

      <Lightbox src={receiptView} alt="Comprobante de compra" onClose={() => setReceiptView(null)} />
    </PageShell>
  );
}

function CardExpensesDrawer({
  card,
  onViewReceipt,
  onEditCard,
}: {
  card: CardT;
  onViewReceipt: (url: string) => void;
  onEditCard: () => void;
}) {
  const { db, deleteExpense } = useStore();
  const [filter, setFilter] = useState<"all" | "own" | "msi" | "papas">("all");

  const all = db.expenses.filter((e) => e.cardId === card.id).sort((a, b) => b.date.localeCompare(a.date));
  const items = all.filter((e) => {
    if (filter === "own") return !e.forParents;
    if (filter === "msi") return !!e.msiMonths;
    if (filter === "papas") return e.forParents;
    return true;
  });
  const total = items.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="mt-2">
      <div
        className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-surface2 px-4 py-3"
        style={{ border: "1px solid var(--glass-border)" }}
      >
        <div>
          <p className="text-xs text-mute">
            {items.length} movimiento{items.length === 1 ? "" : "s"}
          </p>
          <p className="num text-2xl font-bold text-ink">{mxn(total)}</p>
        </div>
        <button type="button" onClick={onEditCard} className="btn btn-ghost !rounded-full !px-3.5 text-xs">
          <Pencil size={13} aria-hidden="true" />
          Editar tarjeta
        </button>
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { v: "all", l: "Todos" },
          { v: "own", l: "Propios" },
          { v: "msi", l: "MSI" },
          { v: "papas", l: "Papás" },
        ]}
      />

      <div className="mt-3">
        {items.length === 0 ? (
          <Empty icon={<Receipt size={18} aria-hidden="true" />} text="Sin cargos con este filtro en esta tarjeta." />
        ) : (
          items.map((e) => (
            <div key={e.id} className="row">
              <div className="flex min-w-0 items-center gap-2.5">
                {e.receipt && (
                  <button
                    type="button"
                    onClick={() => onViewReceipt(e.receipt!)}
                    aria-label={`Ver ticket de ${e.concept}`}
                    className="shrink-0 overflow-hidden rounded-lg border border-line/70 bg-surface2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.receipt} alt="" width={36} height={36} className="h-9 w-9 object-cover" />
                  </button>
                )}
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
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <p className="num text-[14px] font-bold text-ink">{mxn(e.amount)}</p>
                <button
                  type="button"
                  aria-label={`Eliminar cargo ${e.concept}`}
                  className="grid h-11 w-11 -mr-2 place-items-center rounded-xl text-mute transition-colors hover:text-rose-500"
                  onClick={() => confirm("¿Eliminar cargo?") && deleteExpense(e.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const Info = ({ l, v, tone = "text-ink" }: { l: string; v: string; tone?: string }) => (
  <div className="min-w-0">
    <p className="text-[11px] font-medium text-mute">{l}</p>
    <p className={`num mt-0.5 truncate text-[15px] font-semibold ${tone}`}>{v}</p>
  </div>
);

function CardForm({ initial, onDone }: { initial?: CardT; onDone: () => void }) {
  const { addCard, updateCard } = useStore();
  const [mode, setMode] = useState<"days" | "fixed">(initial && !initial.paymentDays ? "fixed" : "days");
  const [f, setF] = useState({
    bank: initial?.bank ?? "",
    name: initial?.name ?? "",
    last4: initial?.last4 ?? "",
    limit: initial ? String(initial.limit) : "",
    cut: initial ? String(initial.cutDay) : "15",
    days: initial?.paymentDays ? String(initial.paymentDays) : "20",
    due: initial ? String(initial.dueDay) : "5",
    color: initial?.color ?? CARD_COLORS[0],
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const cutDay = Math.min(31, Math.max(1, +f.cut || 1));
  const paymentDays = mode === "days" ? Math.min(60, Math.max(1, +f.days || 15)) : undefined;
  const dueDay = Math.min(31, Math.max(1, +f.due || 1));

  const previewCard: CardT = {
    id: "preview",
    bank: f.bank || "Banco",
    name: f.name || "Tarjeta",
    last4: f.last4 || "0000",
    limit: parseFloat(f.limit) || 1,
    color: f.color,
    cutDay,
    dueDay,
    paymentDays,
  };
  const pLastCut = lastCut(previewCard);
  const pNextCut = nextCut(previewCard);
  const pDue = dueAfter(previewCard, pLastCut);
  const computedDueDay = pDue.getDate();

  const ok = f.bank.trim() && f.name.trim() && /^\d{4}$/.test(f.last4) && parseFloat(f.limit) > 0;

  return (
    <div>
      <label htmlFor="c-bank" className="label">
        Banco o institución
      </label>
      <input id="c-bank" name="bank" autoComplete="off" className="input" value={f.bank} onChange={set("bank")} placeholder="Ej. Plata, Nu, BBVA…" />
      <label htmlFor="c-name" className="label">
        Nombre de la tarjeta
      </label>
      <input id="c-name" name="cardName" autoComplete="off" className="input" value={f.name} onChange={set("name")} placeholder="Ej. Plata Card, Morada…" />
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
      </div>

      <label htmlFor="c-cut" className="label">
        Día de corte (1–31)
      </label>
      <input id="c-cut" name="cutDay" className="input num" type="number" inputMode="numeric" min={1} max={31} value={f.cut} onChange={set("cut")} />

      <p className="label">Plazo para pagar después del corte</p>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { v: "days", l: "Días tras corte" },
          { v: "fixed", l: "Día fijo del mes" },
        ]}
      />

      {mode === "days" ? (
        <>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {GRACE_PRESETS.map((p) => (
              <button
                key={p.d}
                type="button"
                aria-pressed={+f.days === p.d}
                onClick={() => setF({ ...f, days: String(p.d) })}
                className={`num min-h-[38px] rounded-xl px-3 text-xs font-semibold transition-colors ${
                  +f.days === p.d ? "bg-accent text-white" : "bg-surface2 text-mute hover:text-ink"
                }`}
              >
                {p.l}
              </button>
            ))}
          </div>
          <label htmlFor="c-days" className="label">
            Días de plazo exactos (ej. 15 para Nu, 30 para Plata)
          </label>
          <input
            id="c-days"
            name="paymentDays"
            className="input num"
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            value={f.days}
            onChange={set("days")}
          />
        </>
      ) : (
        <>
          <label htmlFor="c-due" className="label">
            Día límite de pago del mes (1–31)
          </label>
          <input id="c-due" name="dueDay" className="input num" type="number" inputMode="numeric" min={1} max={31} value={f.due} onChange={set("due")} />
        </>
      )}

      {/* Vista previa calculada */}
      <div
        className="mt-3.5 rounded-2xl bg-surface2/80 px-3.5 py-3 text-xs"
        style={{ border: "1px solid var(--glass-border)" }}
      >
        <p className="font-semibold text-ink">Vista previa de fechas</p>
        <p className="num mt-1 text-mute">
          Último corte: <strong className="text-ink">{fmtDate(pLastCut)}</strong> → Límite:{" "}
          <strong className="text-accent">{fmtDate(pDue)}</strong>
        </p>
        <p className="num mt-0.5 text-mute">
          Próximo corte: <strong className="text-ink">{fmtDate(pNextCut)}</strong>
        </p>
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
          const payload = {
            bank: f.bank.trim(),
            name: f.name.trim(),
            last4: f.last4,
            limit: parseFloat(f.limit),
            cutDay,
            dueDay: mode === "days" ? computedDueDay : dueDay,
            paymentDays,
            color: f.color,
          };
          if (initial) updateCard(initial.id, payload);
          else addCard(payload);
          onDone();
        }}
      >
        {initial ? "Guardar cambios" : "Guardar tarjeta"}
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
