"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, CreditCard, HeartHandshake, LayoutDashboard, TrendingUp, Wallet } from "lucide-react";

const slidesBase = [
  {
    Icon: LayoutDashboard,
    tint: "bg-accent/14 text-accent border-accent/25",
    title: "Bienvenido a Finanzas",
    text: "Todo tu dinero en un solo lugar. Empiezas desde cero: tú decides qué registrar y cuándo.",
  },
  {
    Icon: Wallet,
    tint: "bg-emerald-500/14 text-emerald-500 border-emerald-500/25",
    title: "Cuentas e ingresos",
    text: "Crea tus cuentas (efectivo, débito, ahorro) y registra tus ingresos fijos o extras. Tu patrimonio neto se calcula solo.",
  },
  {
    Icon: CreditCard,
    tint: "bg-sky-500/14 text-sky-400 border-sky-500/25",
    title: "Tarjetas y MSI",
    text: "Agrega tus tarjetas con fecha de corte y de pago. Las compras a meses sin intereses se proyectan mes a mes.",
  },
  {
    Icon: HeartHandshake,
    tint: "bg-amber-500/14 text-amber-500 border-amber-500/25",
    title: "Compras para tus papás",
    text: "Márcalas con la opción “Papás”: suman a la tarjeta pero no a tus gastos. Adjunta el ticket y compártelo en PDF o WhatsApp.",
  },
  {
    Icon: TrendingUp,
    tint: "bg-emerald-500/14 text-emerald-500 border-emerald-500/25",
    title: "Inversiones al día",
    text: "Registra acciones, ETFs, cripto o CETES. Los precios se actualizan al abrir la app. Empieza creando tu primera cuenta.",
  },
];

const parentSlide = {
  Icon: HeartHandshake,
  tint: "bg-amber-500/14 text-amber-500 border-amber-500/25",
  title: "Lo que le debes a tus hijos",
  text: "Vincula a tus hijos con tu código en la pestaña Hijos. Verás las compras que hicieron por ti con su ticket y podrás registrar pagos.",
};

export function Onboarding({ onDone, role = "child" }: { onDone: () => void; role?: "parent" | "child" }) {
  const [i, setI] = useState(0);
  const slides = role === "parent" ? slidesBase.map((x, k) => (k === 3 ? parentSlide : x)) : slidesBase;
  const s = slides[i];
  const last = i === slides.length - 1;

  return (
    <div
      className="mx-auto flex min-h-dvh max-w-[400px] flex-col px-6"
      style={{
        paddingTop: "max(env(safe-area-inset-top), 24px)",
        paddingBottom: "max(env(safe-area-inset-bottom), 24px)",
      }}
    >
      <div className="flex min-h-[44px] items-center justify-end">
        {!last && (
          <button
            type="button"
            className="min-h-[44px] px-3 text-sm font-medium text-mute transition-colors hover:text-ink"
            onClick={onDone}
          >
            Omitir
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center"
          >
            <div className={`grid h-24 w-24 place-items-center rounded-[2rem] border ${s.tint}`}>
              <s.Icon size={40} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <h1 className="mt-7 text-[28px] font-extrabold leading-tight tracking-tight text-ink">{s.title}</h1>
            <p className="mt-3 max-w-[32ch] text-[15px] leading-relaxed text-mute">{s.text}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mb-6 flex justify-center gap-2" aria-label={`Paso ${i + 1} de ${slides.length}`}>
        {slides.map((_, k) => (
          <button
            key={k}
            type="button"
            aria-label={`Ir al paso ${k + 1}`}
            onClick={() => setI(k)}
            className="flex h-6 items-center px-0.5"
          >
            <span
              className={`block h-2 rounded-full transition-[width,background-color] duration-200 ${
                k === i ? "w-6 bg-accent" : "w-2 bg-line"
              }`}
            />
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-primary w-full py-3.5 text-[15px]"
        onClick={() => (last ? onDone() : setI(i + 1))}
      >
        {last ? "Empezar" : "Siguiente"}
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
