"use client";
import { useState } from "react";
import { ChevronRight, CreditCard, Heart, LayoutDashboard, TrendingUp, Wallet } from "lucide-react";

const slidesBase = [
  { Icon: LayoutDashboard, color: "from-indigo-500 to-violet-600", title: "Bienvenido a Finanzas", text: "Todo tu dinero en un solo lugar. Empiezas desde cero: tú decides qué registrar y cuándo." },
  { Icon: Wallet, color: "from-emerald-500 to-teal-600", title: "Cuentas e ingresos", text: "Crea tus cuentas (efectivo, débito, ahorro) y registra tus ingresos fijos o extras. Tu patrimonio neto se calcula solo." },
  { Icon: CreditCard, color: "from-sky-500 to-blue-700", title: "Tarjetas y MSI", text: "Agrega tus tarjetas con fecha de corte y de pago. Las compras a meses sin intereses se proyectan mes a mes." },
  { Icon: Heart, color: "from-rose-500 to-pink-600", title: "Compras para tus papás", text: "Márcalas con el toggle “Papás”: suman a la tarjeta pero no a tus gastos. Adjunta el ticket y compártelo en PDF o WhatsApp." },
  { Icon: TrendingUp, color: "from-amber-500 to-orange-600", title: "Inversiones al día", text: "Registra acciones, ETFs, cripto o CETES. Los precios se actualizan al abrir la app. Empieza creando tu primera cuenta." },
];

const parentSlide = { Icon: Heart, color: "from-rose-500 to-pink-600", title: "Lo que le debes a tus hijos", text: "Vincula a tus hijos con tu código (lo ves en la pestaña Hijos). Verás las compras que hicieron por ti con su ticket, y podrás registrar tus pagos para que ellos los confirmen." };

export function Onboarding({ onDone, role = "child" }: { onDone: () => void; role?: "parent" | "child" }) {
  const [i, setI] = useState(0);
  const slides = role === "parent" ? slidesBase.map((x, k) => (k === 3 ? parentSlide : x)) : slidesBase;
  const s = slides[i];
  const last = i === slides.length - 1;
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col px-6" style={{ paddingTop: "max(env(safe-area-inset-top), 24px)", paddingBottom: "max(env(safe-area-inset-bottom), 24px)" }}>
      <div className="flex justify-end">{!last && <button className="text-sm text-mute" onClick={onDone}>Omitir</button>}</div>
      <div key={i} className="flex flex-1 animate-fade flex-col items-center justify-center text-center">
        <div className={`grid h-28 w-28 place-items-center rounded-[2rem] bg-gradient-to-br ${s.color} text-white shadow-xl`}><s.Icon size={48} /></div>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">{s.title}</h1>
        <p className="mt-3 text-base leading-relaxed text-mute">{s.text}</p>
      </div>
      <div className="mb-6 flex justify-center gap-2">
        {slides.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-accent" : "w-2 bg-line"}`} />)}
      </div>
      <button className="btn btn-primary w-full py-4 text-base" onClick={() => (last ? onDone() : setI(i + 1))}>
        {last ? "Empezar" : "Siguiente"} <ChevronRight size={18} />
      </button>
    </div>
  );
}
