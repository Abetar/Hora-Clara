"use client";
import {ToastNotice} from "@/components/toast-provider";
import {useState,useTransition} from "react";
import {z} from "zod";
import {designSchema,type Design} from "@/lib/operations/schema";
import {operate} from "@/app/w/[workspaceId]/operations-actions";
const schema=z.object({format:z.literal("hora-clara-template"),version:z.literal(1),name:z.string().min(1).max(100),design:designSchema});
export default function ImportTemplate({workspaceId,onImported}:{workspaceId:string;onImported:()=>Promise<void>}){
 const [preview,setPreview]=useState<{name:string;design:Design}|null>(null),[message,setMessage]=useState(""),[busy,start]=useTransition();
 return <details><ToastNotice message={message} tone={message.startsWith("Diseño importado.")?"success":"error"}/><summary className="hc-summary">Importar un diseño compartido por JSON</summary><p className="hc-muted">Transfiere el diseño, logotipo y textos de la plantilla. No importa clientes, documentos, pagos ni datos bancarios.</p><label>Archivo de diseño<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{const file=e.target.files?.[0];setPreview(null);setMessage("");if(!file)return;start(async()=>{try{if(file.size>1024*1024)throw new Error();const parsed=schema.parse(JSON.parse(await file.text()));setPreview({name:parsed.name,design:parsed.design});}catch{setMessage("Diseño inválido, versión incompatible o archivo mayor de 1 MB.");}});}}/></label>{preview&&<div className="hc-panel" style={{borderTop:`3px solid ${preview.design.color}`,marginTop:16}}><h3>{preview.name}</h3><p className="hc-muted">{preview.design.style} · {preview.design.font} · {preview.design.fontSize} pt</p><p>{preview.design.footer}</p><button disabled={busy} onClick={()=>start(async()=>{try{const result=await operate(workspaceId,"template",preview);if(!result.ok){setMessage(result.error);return;}await onImported();setPreview(null);setMessage("Diseño importado. Ya puedes elegirlo en el asistente.");}catch{setMessage("No se pudo guardar el diseño.");}})}>Confirmar importación del diseño</button></div>}{message&&<p role="status">{message}</p>}</details>;
}
