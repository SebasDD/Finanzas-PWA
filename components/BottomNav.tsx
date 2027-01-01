"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const nav = items.map((it) => (it.href === "/papas" && db.profile?.role === "parent" ? { href: "/hijos", label: "Hijos", Icon: Users } : it));
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/80 backdrop-blur-xl"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-xl justify-around px-2 pt-2 pb-1">
        {nav.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={`flex w-16 flex-col items-center gap-0.5 py-1 text-[10px] font-medium transition active:scale-90 ${active ? "text-accent" : "text-mute"}`}>
                <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
