"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Calculator,Clock3,ReceiptText,FileText,ChartNoAxesCombined,Settings,Users,Sun,Moon} from "lucide-react";
import {logout} from "@/app/actions";
import s from "@/app/w/[workspaceId]/simulator.module.css";
export const modules=[{key:"",label:"Simulador",Icon:Calculator},{key:"hours",label:"Registro de horas",Icon:Clock3},{key:"expenses",label:"Suscripciones y gastos",Icon:ReceiptText},{key:"clients",label:"Clientes y proyectos",Icon:Users},{key:"documents",label:"Documentos y cobros",Icon:FileText},{key:"summary",label:"Resumen mensual",Icon:ChartNoAxesCombined},{key:"settings",label:"Ajustes y respaldo",Icon:Settings}];
export type ShellProps={workspaceId:string;workspaceName:string;superadmin:boolean;canSwitch:boolean};
export default function WorkspaceShell(p:ShellProps&{active:string;title:string;children:React.ReactNode;action?:React.ReactNode}){
 const [dark,setDark]=useState(false),[menu,setMenu]=useState(false);
 useEffect(()=>{try{setDark(localStorage.getItem("hc-theme")==="dark"||!localStorage.getItem("hc-theme")&&matchMedia("(prefers-color-scheme: dark)").matches);}catch{}},[]);
 const theme=()=>{setDark(!dark);try{localStorage.setItem("hc-theme",dark?"light":"dark");}catch{}};
 return <div className={s.app} data-theme={dark?"dark":"light"}><a className={s.skip} href="#module-main">Ir al contenido</a><aside className={s.sidebar}><Link className={s.brand} href="/"><span><Clock3 size={20}/></span>Hora Clara</Link><button className="hc-menu" onClick={()=>setMenu(!menu)} aria-expanded={menu}>Menú</button><p className={s.navLabel}>Herramientas</p><nav aria-label="Herramientas" className={`${s.navigation} ${menu?"hc-nav-open":""}`}>{modules.map(({key,label,Icon})=><Link key={key} href={`/w/${p.workspaceId}${key?"/"+key:""}`} aria-current={p.active===key?"page":undefined}><Icon size={18}/>{label}</Link>)}</nav><div className={s.sidebarBottom}><small>{p.workspaceName} · MXN</small><details className={s.account}><summary>Mi cuenta</summary>{p.canSwitch&&<Link href="/?elegir=1">Cambiar espacio</Link>}{p.superadmin&&<Link href="/admin">Administración global</Link>}<Link href="/password">Cambiar contraseña</Link><form action={logout}><button>Salir</button></form></details></div></aside><main className={s.main} id="module-main"><header className={s.header}><div><span className={s.eyebrow}>{p.workspaceName}</span><h1>{p.title}</h1></div><div className={s.headerActions}>{p.action}<button className={s.iconButton} onClick={theme} aria-label={dark?"Activar modo claro":"Activar modo oscuro"}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div></header>{p.children}</main></div>;
}
