"use client";
import { useState } from "react";
import { Loader2, User, Users, Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<"child" | "parent">("child");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const submit = async () => {
    if (!supabase) return;
    setBusy(true);
    setMsg(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error)
        setMsg({
          ok: false,
          t: error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos" : error.message,
        });
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { data: { role } } });
      if (error) setMsg({ ok: false, t: error.message });
      else if (!data.session)
        setMsg({ ok: true, t: "Te enviamos un correo para confirmar tu cuenta. Después inicia sesión." });
    }
    setBusy(false);
  };

  return (
    <div
      className="mx-auto flex min-h-dvh max-w-[400px] flex-col justify-center px-5"
      style={{
        paddingTop: "max(env(safe-area-inset-top), 24px)",
        paddingBottom: "max(env(safe-area-inset-bottom), 24px)",
      }}
    >
      <div
        className="mx-auto grid h-16 w-16 place-items-center rounded-[1.4rem] bg-accent text-white shadow-float"
        style={{
          boxShadow: "0 12px 28px -8px rgb(var(--accent) / 0.55), inset 0 1px 0 rgba(255,255,255,0.28)",
        }}
      >
        <Wallet size={28} strokeWidth={2.2} aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-center text-[28px] font-extrabold tracking-tight text-ink">Finanzas</h1>
      <p className="mt-1 text-center text-sm text-mute">
        {mode === "login" ? "Inicia sesión para consultar tus finanzas" : "Crea tu cuenta y empieza desde cero"}
      </p>

      <div className="card mt-7 !p-5">
        {mode === "signup" && (
          <div className="mb-3">
            <p className="label !mt-0">¿Cómo vas a usar la app?</p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ["child", "Soy hijo/a", "Controlo mis gastos y cobro a papás", User],
                  ["parent", "Soy papá/mamá", "Veo lo que le debo a mis hijos", Users],
                ] as const
              ).map(([v, t, d, Icon]) => {
                const active = role === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRole(v)}
                    className={`rounded-2xl border p-3 text-left transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                      active ? "border-accent bg-accent/12" : "border-line/70 bg-surface2/70"
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-xl ${
                        active ? "bg-accent text-white" : "bg-surface text-mute"
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <p className="mt-2.5 text-[13px] font-semibold text-ink">{t}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-mute">{d}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label htmlFor="auth-email" className={`label ${mode === "signup" ? "" : "!mt-0"}`}>
          Correo electrónico
        </label>
        <input
          id="auth-email"
          name="email"
          className="input"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="tu@correo.com…"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="auth-pass" className="label">
          Contraseña
        </label>
        <input
          id="auth-pass"
          name="password"
          className="input"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="Mínimo 6 caracteres…"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && email && pass.length >= 6 && submit()}
        />

        <div aria-live="polite">
          {msg && (
            <p className={`mt-3 text-xs font-medium ${msg.ok ? "text-emerald-500" : "text-rose-500"}`}>{msg.t}</p>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary mt-5 w-full py-3.5 text-[15px]"
          disabled={busy || !email || pass.length < 6}
          onClick={submit}
        >
          {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {busy ? "Verificando…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </div>

      <button
        type="button"
        className="mx-auto mt-4 min-h-[44px] px-4 text-sm font-semibold text-accent transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-xl"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setMsg(null);
        }}
      >
        {mode === "login" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Inicia sesión"}
      </button>
    </div>
  );
}
