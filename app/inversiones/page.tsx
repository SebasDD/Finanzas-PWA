"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, RefreshCw, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Badge, Card, Empty, PageHeader, PageShell, SectionTitle, Segmented, Select, Sheet } from "@/components/ui";
import { useStore } from "@/lib/store";
import { portfolio } from "@/lib/finance";
import { iso, mxn, num, pct } from "@/lib/format";
import { Currency, InvType } from "@/lib/types";

const TYPES: Record<InvType, { l: string; color: string }> = {
  stock: { l: "Acciones", color: "#2F7CF6" },
  etf: { l: "ETFs", color: "#06B6D4" },
  crypto: { l: "Cripto", color: "#F59E0B" },
  fixed: { l: "Renta fija", color: "#10B981" },
};

export default function Inversiones() {
  const { db, refreshPrices, refreshing, deleteInvestment } = useStore();
  const [open, setOpen] = useState(false);
  const p = portfolio(db);
  const byType = (Object.keys(TYPES) as InvType[])
    .map((t) => ({
      t,
      name: TYPES[t].l,
      color: TYPES[t].color,
      value: p.rows.filter((r) => r.inv.type === t).reduce((s, r) => s + r.value, 0),
    }))
    .filter((x) => x.value > 0);

  return (
    <PageShell>
      <PageHeader
        title="Inversiones"
        sub={
          refreshing
            ? "Actualizando precios…"
            : db.pricesAt
              ? `Actualizado ${new Date(db.pricesAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`
              : "Precios de referencia"
        }
        right={
          <>
            <motion.button
              type="button"
              aria-label="Actualizar precios de mercado"
              aria-busy={refreshing}
              disabled={refreshing}
              onClick={refreshPrices}
              whileTap={{ scale: 0.94 }}
              className="btn btn-ghost !rounded-full !px-3.5"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin text-accent" : ""} aria-hidden="true" />
              <span className="text-xs font-semibold">{refreshing ? "Actualizando…" : "Actualizar"}</span>
            </motion.button>
            <button
              type="button"
              aria-label="Agregar inversión"
              onClick={() => setOpen(true)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white shadow-sm transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Plus size={20} aria-hidden="true" />
            </button>
          </>
        }
      />

      {/* Hero Portafolio */}
      <section
        aria-label="Resumen de portafolio"
        className="relative overflow-hidden rounded-[1.85rem] bg-surface p-5"
        style={{
          border: "1px solid var(--glass-border)",
          backgroundImage:
            p.pnl >= 0
              ? "radial-gradient(110% 85% at 0% 0%, rgba(16, 185, 129, 0.13) 0%, transparent 60%)"
              : "radial-gradient(110% 85% at 0% 0%, rgba(244, 63, 94, 0.13) 0%, transparent 60%)",
          boxShadow: "var(--card-shadow), inset 0 1px 0 var(--glass-highlight)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-mute">Valor del portafolio</p>
          <Badge tone="neutral">USD/MXN {num(db.fx, 2)}</Badge>
        </div>

        <p className="num mt-2 text-[36px] font-extrabold leading-none tracking-tight text-ink">{mxn(p.value)}</p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <Badge tone={p.pnl >= 0 ? "positive" : "negative"} className="!px-3 !py-1 !text-xs">
            {p.pnl >= 0 ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
            {p.pnl >= 0 ? "+" : "−"}
            {mxn(Math.abs(p.pnl), 0)} ({pct(p.pnlPct)})
          </Badge>
          <span className="num text-xs text-mute">Invertido {mxn(p.cost, 0)}</span>
        </div>
      </section>

      {/* Distribución del portafolio */}
      {byType.length > 0 && (
        <>
          <SectionTitle>Distribución</SectionTitle>
          <Card className="!p-4">
            <div className="flex items-center gap-4">
              <div className="relative h-40 w-40 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byType}
                      dataKey="value"
                      innerRadius={52}
                      outerRadius={74}
                      paddingAngle={4}
                      cornerRadius={6}
                      stroke="none"
                    >
                      {byType.map((x) => (
                        <Cell key={x.t} fill={x.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => mxn(Number(v), 0)}
                      contentStyle={{
                        background: "rgb(var(--surface))",
                        border: "1px solid var(--glass-border)",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="num text-xl font-bold leading-none text-ink">{p.rows.length}</span>
                  <span className="mt-0.5 text-[11px] text-mute">activos</span>
                </div>
              </div>
              <ul className="min-w-0 flex-1 space-y-2.5 text-sm">
                {byType.map((x) => (
                  <li key={x.t} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: x.color }} aria-hidden="true" />
                      <span className="truncate text-[13px] font-medium text-ink">{x.name}</span>
                    </span>
                    <div className="num shrink-0 text-right">
                      <span className="text-[13px] font-semibold text-ink">
                        {p.value ? ((x.value / p.value) * 100).toFixed(0) : 0}%
                      </span>
                      <span className="block text-[11px] text-mute">{mxn(x.value, 0)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </>
      )}

      {/* Lista de activos */}
      <SectionTitle>Activos</SectionTitle>
      <Card className="!py-1">
        {p.rows.length === 0 ? (
          <Empty
            icon={<TrendingUp size={20} aria-hidden="true" />}
            text="Agrega tus acciones, ETFs, cripto o pagarés/CETES para seguir su rendimiento."
          />
        ) : (
          p.rows.map(({ inv, value, pnl, pnlPct, price, live }) => {
            const typeColor = TYPES[inv.type].color;
            return (
              <div key={inv.id} className="row">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl font-mono text-[11px] font-bold"
                    style={{ background: `${typeColor}1F`, color: typeColor }}
                  >
                    {inv.symbol.slice(0, 4)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <p className="shrink-0 text-[14px] font-bold text-ink">{inv.symbol}</p>
                      <span className="truncate text-xs text-mute">{inv.name}</span>
                    </div>
                    <p className="num mt-0.5 truncate text-xs text-mute">
                      {inv.type === "fixed"
                        ? `${mxn(inv.avgPrice, 0)} al ${inv.rate}% anual`
                        : `${num(inv.qty, 4)} × ${num(price ?? 0)} ${inv.currency}${live ? "" : " (est.)"}`}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-right">
                  <div>
                    <p className="num text-[14px] font-bold text-ink">{mxn(value, 0)}</p>
                    <Badge tone={pnl >= 0 ? "positive" : "negative"} className="mt-0.5 !px-2 !py-0">
                      {pct(pnlPct)}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    aria-label={`Eliminar ${inv.symbol}`}
                    className="grid h-11 w-11 -mr-2 place-items-center rounded-xl text-mute transition-colors hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                    onClick={() => confirm("¿Eliminar activo?") && deleteInvestment(inv.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </Card>
      <p className="mt-3 px-2 text-center text-[11px] text-mute">
        Precios vía /api/prices (Finnhub y CoinGecko). Valores convertidos a MXN con fines informativos.
      </p>

      <Sheet open={open} onClose={() => setOpen(false)} title="Nuevo activo">
        <InvForm onDone={() => setOpen(false)} />
      </Sheet>
    </PageShell>
  );
}

function InvForm({ onDone }: { onDone: () => void }) {
  const { addInvestment } = useStore();
  const [type, setType] = useState<InvType>("stock");
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [cur, setCur] = useState<Currency>("USD");
  const [rate, setRate] = useState("");
  const [start, setStart] = useState(iso(new Date()));
  const fixed = type === "fixed";
  const ok = fixed ? parseFloat(price) > 0 && name.trim() : symbol.trim() && parseFloat(qty) > 0 && parseFloat(price) > 0;
  return (
    <div>
      <label htmlFor="inv-type" className="label">
        Tipo de activo
      </label>
      <Select
        id="inv-type"
        value={type}
        onChange={(v) => {
          setType(v as InvType);
          if (v === "fixed") setCur("MXN");
        }}
      >
        {(Object.keys(TYPES) as InvType[]).map((t) => (
          <option key={t} value={t}>
            {TYPES[t].l}
          </option>
        ))}
      </Select>
      {!fixed && (
        <>
          <label htmlFor="inv-sym" className="label">
            Ticker / símbolo
          </label>
          <input
            id="inv-sym"
            name="symbol"
            autoComplete="off"
            spellCheck={false}
            className="input font-mono uppercase"
            autoCapitalize="characters"
            placeholder="AAPL, VOO, BTC…"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
          />
        </>
      )}
      <label htmlFor="inv-name" className="label">
        Nombre
      </label>
      <input
        id="inv-name"
        name="assetName"
        autoComplete="off"
        className="input"
        placeholder={fixed ? "Ej. CETES 28 días…" : "Opcional…"}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      {!fixed && (
        <>
          <label htmlFor="inv-qty" className="label">
            Cantidad de títulos
          </label>
          <input
            id="inv-qty"
            name="qty"
            autoComplete="off"
            className="input num"
            inputMode="decimal"
            placeholder="0.00…"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </>
      )}
      <label htmlFor="inv-price" className="label">
        {fixed ? "Capital invertido" : "Precio promedio de compra"}
      </label>
      <input
        id="inv-price"
        name="avgPrice"
        autoComplete="off"
        className="input num"
        inputMode="decimal"
        placeholder="0.00…"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      <p className="label">Moneda</p>
      <Segmented
        value={cur}
        onChange={setCur}
        options={[
          { v: "MXN", l: "MXN" },
          { v: "USD", l: "USD" },
        ]}
      />
      {fixed && (
        <>
          <label htmlFor="inv-rate" className="label">
            Tasa anual (%)
          </label>
          <input
            id="inv-rate"
            name="rate"
            autoComplete="off"
            className="input num"
            inputMode="decimal"
            placeholder="Ej. 9.5…"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
          <label htmlFor="inv-start" className="label">
            Fecha de inicio
          </label>
          <input
            id="inv-start"
            name="startDate"
            type="date"
            className="input num"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </>
      )}
      <button
        type="button"
        disabled={!ok}
        className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
        onClick={() => {
          addInvestment({
            type,
            symbol: fixed ? symbol || name.slice(0, 8).toUpperCase() : symbol,
            name: name.trim() || symbol,
            qty: fixed ? 1 : parseFloat(qty),
            avgPrice: parseFloat(price),
            currency: cur,
            ...(fixed ? { rate: parseFloat(rate) || 0, startDate: start } : {}),
          });
          onDone();
        }}
      >
        Guardar activo
      </button>
    </div>
  );
}
