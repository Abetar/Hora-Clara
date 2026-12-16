"use client";
import {ToastNotice} from "@/components/toast-provider";
import { useActionState } from "react";
import { changePassword } from "../actions";
export default function PasswordForm() {
 const [state, action, pending] = useActionState(changePassword, { error: "" });
 return <form action={action} className="panel"><ToastNotice message={state.error} tone="error"/><label>Contraseña actual<input name="current" type="password" autoComplete="current-password" maxLength={128} required /></label><label>Nueva contraseña<input name="password" type="password" autoComplete="new-password" minLength={14} maxLength={128} required /></label><label>Confirma la nueva contraseña<input name="confirmation" type="password" autoComplete="new-password" minLength={14} maxLength={128} required /></label>{state.error && <p role="alert" className="error">{state.error}</p>}<button disabled={pending}>Guardar contraseña</button></form>;
}
