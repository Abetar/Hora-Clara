"use client";
import {useState,useTransition} from "react";
import {startPages} from "@/lib/start-page";
import {saveStartPage} from "@/app/preferences";
import {useToast} from "./toast-provider";
export default function StartPageSettings({initial}:{initial:string}){const [value,setValue]=useState(initial),[busy,start]=useTransition(),notify=useToast();return <section className="hc-panel"><span className="hc-eyebrow">A TU MANERA</span><h2>Tu pantalla de inicio</h2><p className="hc-muted">Elige qué quieres ver al entrar a un espacio. Esta preferencia es solo para tu cuenta y se conserva entre dispositivos.</p><form onSubmit={e=>{e.preventDefault();start(async()=>{try{const result=await saveStartPage(value);notify(result.ok?"Pantalla de inicio guardada.":"No se pudo guardar la preferencia.",result.ok?"success":"error");}catch{notify("No se pudo conectar. Inténtalo de nuevo.","error");}});}}><label>Abrir al iniciar sesión<select value={value} onChange={e=>setValue(e.target.value)}>{startPages.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></label><div><button disabled={busy}>{busy?"Guardando…":"Guardar preferencia"}</button></div></form></section>;}
