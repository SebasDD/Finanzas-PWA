"use client";
import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, PageHeader, Pnl, SectionTitle, Segmented, Select, Sheet } from "@/components/ui";
import { useStore } from "@/lib/store";
import { portfolio } from "@/lib/finance";
import { iso, mxn, num, pct } from "@/lib/format";
import { Currency, InvType } from "@/lib/types";

const TYPES: Record<InvType, { l: string; color: string }> = {
  stock: { l: "Acciones", color: "#6366f1" },
  etf: { l: "ETFs", color: "#06b6d4" },
  crypto: { l: "Cripto", color: "#f59e0b" },
  fixed: { l: "Renta fija", color: "#10b981" },
};

export default function Inversiones() {
  const { db, refreshPrices, refreshing, deleteInvestment } = useStore();
  const [open, setOpen] = useState(false);
  const p = portfolio(db);
  const byType = (Object.keys(TYPES) as InvType[])
    .map((t) => ({ t, name: TYPES[t].l, color: TYPES[t].color, value: p.rows.filter((r) => r.inv.type === t).reduce((s, r) => s + r.value, 0) }))
    .filter((x) => x.value > 0);

  return (
    <>
      <PageHeader title="Inversiones" sub={db.pricesAt ? `Actualizado ${new Date(db.pricesAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}` : "Precios de respaldo"}
        right={<><button aria-label="Actualizar precios" onClick={refreshPrices} className="grid h-10 w-10 place-items-center rounded-full border border-line/70 bg-surface"><RefreshCw size={18} className={refreshing ? "animate-spin" : ""} /></button><button aria-label="Agregar" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full bg-accent text-white"><Plus size={20} /></button></>} />

      <Card>
        <p className="text-xs text-mute">Valor del portafolio (MXN) · USD/MXN {num(db.fx, 2)}</p>
        <p className="num text-3xl font-bold">{mxn(p.value)}</p>
        <p className="mt-1 text-sm"><Pnl v={p.pnl}>{p.pnl >= 0 ? "+" : "−"}{mxn(Math.abs(p.pnl))} ({pct(p.pnlPct)})</Pnl> <span className="text-mute">sobre {mxn(p.cost, 0)}</span></p>
      </Card>

      <SectionTitle>Distribución</SectionTitle>
      <Card>
        <div className="flex items-center gap-4">
          <div className="h-40 w-40 shrink-0">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byType} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={3} stroke="none">
                  {byType.map((x) => <Cell key={x.t} fill={x.color} />)}
                </Pie>
                <Tooltip formatter={(v) => mxn(Number(v), 0)} contentStyle={{ background: "rgb(var(--surface))", border: "1px solid rgb(var(--line))", borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="flex-1 space-y-2 text-sm">
            {byType.map((x) => (
              <li key={x.t} className="flex items-center justify-between"><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />{x.name}</span><span className="num text-mute">{p.value ? ((x.value / p.value) * 100).toFixed(0) : 0}%</span></li>
            ))}
          </ul>
        </div>
      </Card>

      <SectionTitle>Activos</SectionTitle>
      <Card className="py-1">
        {p.rows.map(({ inv, value, pnl, pnlPct, price, live }) => (
          <div key={inv.id} className="row">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{inv.symbol} <span className="font-normal text-mute">· {inv.name}</span></p>
              <p className="num text-xs text-mute">
                {inv.type === "fixed" ? `${mxn(inv.avgPrice, 0)} a ${inv.rate}% anual` : `${num(inv.qty, 6)} × ${num(price ?? 0)} ${inv.currency}${live ? "" : " (est.)"}`}
              </p>
            </div>
            <div className="flex items-center gap-3 text-right">
              <div>
                <p className="num text-sm font-semibold">{mxn(value, 0)}</p>
                <p className="text-xs"><Pnl v={pnl}>{pnl >= 0 ? "+" : "−"}{mxn(Math.abs(pnl), 0)} · {pct(pnlPct)}</Pnl></p>
              </div>
              <button aria-label="Eliminar" className="text-mute" onClick={() => confirm("¿Eliminar activo?") && deleteInvestment(inv.id)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </Card>
      <p className="mt-3 px-2 text-center text-[11px] text-mute">Precios: Yahoo Finance (acciones/ETFs) y CoinGecko (cripto) vía /api/prices. Información con fines informativos.</p>

      <Sheet open={open} onClose={() => setOpen(false)} title="Nuevo activo"><InvForm onDone={() => setOpen(false)} /></Sheet>
    </>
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
      <label className="label">Tipo</label>
      <Select value={type} onChange={(v) => { setType(v as InvType); if (v === "fixed") setCur("MXN"); }}>{(Object.keys(TYPES) as InvType[]).map((t) => <option key={t} value={t}>{TYPES[t].l}</option>)}</Select>
      {!fixed && (<><label className="label">Ticker / símbolo</label><input className="input" autoCapitalize="characters" placeholder="AAPL, VOO, BTC…" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} /></>)}
      <label className="label">Nombre</label><input className="input" placeholder={fixed ? "CETES 28 días" : "Opcional"} value={name} onChange={(e) => setName(e.target.value)} />
      {!fixed && (<><label className="label">Cantidad de títulos</label><input className="input" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} /></>)}
      <label className="label">{fixed ? "Capital invertido" : "Precio promedio de compra"}</label><input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
      <label className="label">Moneda</label><Segmented value={cur} onChange={setCur} options={[{ v: "MXN", l: "MXN" }, { v: "USD", l: "USD" }]} />
      {fixed && (<><label className="label">Tasa anual %</label><input className="input" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /><label className="label">Fecha de inicio</label><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></>)}
      <button disabled={!ok} className="btn btn-primary mt-5 w-full" onClick={() => {
        addInvestment({ type, symbol: fixed ? (symbol || name.slice(0, 8).toUpperCase()) : symbol, name: name.trim() || symbol, qty: fixed ? 1 : parseFloat(qty), avgPrice: parseFloat(price), currency: cur, ...(fixed ? { rate: parseFloat(rate) || 0, startDate: start } : {}) });
        onDone();
      }}>Guardar</button>
    </div>
  );
}
