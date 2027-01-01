"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { CreditCard, Heart, Home, TrendingUp, Users, Wallet } from "lucide-react";
import { useStore } from "@/lib/store";

const items = [
  { href: "/", label: "Inicio", Icon: Home },
  { href: "/cuentas", label: "Cuentas", Icon: Wallet },
  { href: "/tarjetas", label: "Tarjetas", Icon: CreditCard },
  { href: "/papas", label: "Papás", Icon: Heart },
  { href: "/inversiones", label: "Inversión", Icon: TrendingUp },
];

export function BottomNav() {
  const path = usePathname();
  const { db } = useStore();
  const nav = items.map((it) =>
    it.href === "/papas" && db.profile?.role === "parent" ? { href: "/hijos", label: "Hijos", Icon: Users } : it
  );

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 bg-surface/85 backdrop-blur-2xl"
      style={{
        borderTop: "1px solid var(--glass-border)",
        paddingBottom: "max(env(safe-area-inset-bottom), 6px)",
      }}
    >
      <ul className="mx-auto grid max-w-[460px] grid-cols-5 px-2 pt-1.5 pb-1">
        {nav.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href} className="flex justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[48px] w-full max-w-[74px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                  active ? "text-accent" : "text-mute hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-x-1 inset-y-0.5 rounded-2xl bg-accent/12"
                    aria-hidden="true"
                  />
                )}
                <Icon size={21} strokeWidth={active ? 2.3 : 1.75} className="relative z-10" aria-hidden="true" />
                <span className="relative z-10 truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
