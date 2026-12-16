"use client";
import {useActionState,useState} from "react";
import {ToastNotice} from "@/components/toast-provider";
import {manage} from "./actions";
export default function AdminForm({children,label="Guardar cambios"}:{children:React.ReactNode;label?:string}){
 const [state,action,pending]=useActionState(manage,{error:""}),[buttonLabel,setButtonLabel]=useState(label);
 return <form action={action} className="hc-admin-form" onChange={event=>{const target=event.target;if(target instanceof HTMLSelectElement&&target.name==="action")setButtonLabel(target.selectedOptions[0]?.textContent??label);}}><ToastNotice message={state.error} tone="error"/><ToastNotice message={state.success??""} tone="success"/>{children}{state.error&&<p role="alert" className="hc-form-error">{state.error}</p>}{state.temporary&&<div className="hc-temporary" role="status"><strong>Credencial temporal</strong><p>Entrégala por un canal privado. Solo se muestra en esta sesión y deberá cambiarse al entrar.</p><output>{state.temporary}</output></div>}<div className="hc-actions"><button disabled={pending}>{pending?"Guardando…":buttonLabel}</button></div></form>;
}
