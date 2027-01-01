"use client";
import { useState } from "react";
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
      if (error) setMsg({ ok: false, t: error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos" : error.message });
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { data: { role } } });
      if (error) setMsg({ ok: false, t: error.message });
      else if (!data.session) setMsg({ ok: true, t: "Te enviamos un correo para confirmar tu cuenta. Después inicia sesión." });
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-[1.6rem] bg-gradient-to-br from-indigo-500 to-cyan-400 text-4xl font-extrabold text-white shadow-xl">$</div>
      <h1 className="mt-6 text-center text-3xl font-bold tracking-tight">Finanzas</h1>
      <p className="mt-1 text-center text-sm text-mute">{mode === "login" ? "Inicia sesión para ver tus finanzas" : "Crea tu cuenta, empiezas en ceros"}</p>

      {mode === "signup" && (
        <>
          <label className="label mt-8">¿Cómo vas a usar la app?</label>
          <div className="grid grid-cols-2 gap-2">
            {([["child", "🧑 Soy hijo/a", "Llevo mis finanzas y cobro a mis papás"], ["parent", "👨‍👩‍👧 Soy papá/mamá", "Veo lo que le debo a mis hijos"]] as const).map(([v, t, d]) => (
              <button key={v} onClick={() => setRole(v)} className={`rounded-2xl border p-3 text-left transition active:scale-95 ${role === v ? "border-accent bg-accent/10" : "border-line bg-surface2"}`}>
                <p className="text-sm font-semibold">{t}</p>
                <p className="mt-1 text-[11px] leading-tight text-mute">{d}</p>
              </button>
            ))}
          </div>
        </>
      )}

      <label className={`label ${mode === "signup" ? "" : "mt-8"}`}>Correo</label>
      <input className="input" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label className="label">Contraseña</label>
      <input className="input" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={pass} onChange={(e) => setPass(e.target.value)} onKeyDown={(e) => e.key === "Enter" && email && pass.length >= 6 && submit()} />
      {mode === "signup" && <p className="mt-1 text-xs text-mute">Mínimo 6 caracteres.</p>}

      {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-emerald-500" : "text-rose-500"}`}>{msg.t}</p>}

      <button className="btn btn-primary mt-6 w-full py-4 text-base" disabled={busy || !email || pass.length < 6} onClick={submit}>
        {busy ? "Un momento…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
      </button>
      <button className="mt-4 text-sm text-accent" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMsg(null); }}>
        {mode === "login" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Inicia sesión"}
      </button>
    </div>
  );
}
