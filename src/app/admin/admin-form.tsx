"use client";
import { useActionState } from "react";
import { manage } from "./actions";
export default function AdminForm({ children }: { children: React.ReactNode }) {
 const [state, action, pending] = useActionState(manage, { error: "" });
 return <form action={action}>{children}{state.error && <p role="alert" className="error">{state.error}</p>}{state.temporary && <div role="status"><p>Credencial temporal. Cópiala y entrégala por un canal privado; al cerrar esta vista dejará de mostrarse.</p><output style={{overflowWrap:"anywhere"}}>{state.temporary}</output></div>}<button disabled={pending}>{pending ? "Guardando…" : "Aplicar"}</button></form>;
}
