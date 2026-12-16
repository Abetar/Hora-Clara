"use client";
import {createContext,useCallback,useContext,useEffect,useState} from "react";
import {CheckCircle2,AlertCircle,Info,X} from "lucide-react";
type Tone="success"|"error"|"info";
type Notice={id:number;message:string;tone:Tone};
const Context=createContext<(message:string,tone?:Tone)=>void>(()=>{});
function Toast({notice,onClose}:{notice:Notice;onClose:(id:number)=>void}){const [paused,setPaused]=useState(false);useEffect(()=>{if(paused||notice.tone==="error")return;const id=setTimeout(()=>onClose(notice.id),7000);return()=>clearTimeout(id);},[notice,onClose,paused]);const Icon=notice.tone==="error"?AlertCircle:notice.tone==="success"?CheckCircle2:Info;return <div className={`hc-toast hc-toast-${notice.tone}`} role={notice.tone==="error"?"alert":"status"} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}><Icon size={20} aria-hidden="true"/><div><strong>{notice.tone==="error"?"No se pudo completar":notice.tone==="success"?"Listo":"Aviso"}</strong><p>{notice.message}</p></div><button type="button" aria-label="Cerrar notificación" onClick={()=>onClose(notice.id)}><X size={17}/></button></div>;}
export function ToastProvider({children}:{children:React.ReactNode}){const [notices,setNotices]=useState<Notice[]>([]);const notify=useCallback((message:string,tone:Tone="info")=>setNotices(rows=>[...rows.slice(-2),{id:Date.now()+Math.random(),message,tone}]),[]),close=useCallback((id:number)=>setNotices(rows=>rows.filter(n=>n.id!==id)),[]);return <Context.Provider value={notify}>{children}<section className="hc-toast-region" aria-label="Notificaciones">{notices.map(n=><Toast key={n.id} notice={n} onClose={close}/>)}</section></Context.Provider>;}
export const useToast=()=>useContext(Context);
export function ToastNotice({message,tone="info"}:{message:string;tone?:Tone}){const notify=useToast();useEffect(()=>{if(message)notify(message,tone);},[message,tone,notify]);return null;}
