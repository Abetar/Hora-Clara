"use client";
import { signIn } from "next-auth/react";
import AccountShell from "@/components/account-shell";
import { useState } from "react";
export default function Login() {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  return <AccountShell narrow title="Bienvenido de nuevo" description="Tu tiempo, tus cuentas, en orden."><section className="panel"><h2>Iniciar sesión</h2><form onSubmit={async e => {
    e.preventDefault(); setBusy(true); setError(""); const f = new FormData(e.currentTarget);
    try { const result = await signIn("credentials", { email: f.get("email"), password: f.get("password"), redirect: false });
      if (result?.ok) window.location.assign("/app"); else setError("No fue posible iniciar sesión. Revisa tus credenciales o inténtalo más tarde.");
    } catch { setError("No fue posible conectar. Inténtalo de nuevo."); } finally { setBusy(false); }
  }}><label>Correo electrónico<input name="email" type="email" autoComplete="username" maxLength={254} required /></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" maxLength={128} required /></label>{error && <p role="alert" className="error">{error}</p>}<button disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button></form></section></AccountShell>;
}
