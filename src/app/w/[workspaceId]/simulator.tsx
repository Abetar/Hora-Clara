"use client";
import {ToastNotice} from "@/components/toast-provider";
import Link from "next/link";
import { useEffect,useMemo,useRef,useState,useTransition } from "react";
import { Calculator,Clock3,ReceiptText,FileText,ChartNoAxesCombined,Settings,ArrowLeft,Sun,Moon,Check,Cloud,Copy,Plus,RotateCcw } from "lucide-react";
import { defaultSimulation,simulationSchema,type SimulationInput,type SavedSimulation } from "@/lib/simulator/schema";
import { calculateSimulation } from "@/lib/simulator/finance";
import { save,remove,draft } from "./actions";
import s from "./simulator.module.css";
import WorkspaceShell from "@/components/workspace-shell";
import ImportSimulations from "./import-simulations";
import { modules } from "@/components/workspace-shell";
import { logout } from "../../actions";
type Props={workspaceId:string;workspaceName:string;superadmin:boolean;canSwitch:boolean;initial:SimulationInput;draftRevision:number;saved:SavedSimulation[]};
const money=(v:string|null|undefined)=>{
 if(v==null)return "No disponible";
 const [whole,fraction="00"]=v.replace("-","").split(".");
 return (v.startsWith("-")?"-":"")+"$"+BigInt(whole).toLocaleString("es-MX")+"."+fraction.padEnd(2,"0");
};
type NumericKey={ [K in keyof SimulationInput]:SimulationInput[K] extends number?K:never }[keyof SimulationInput];
export default function Simulator(p:Props){
 const [input,setInput]=useState(p.initial),[name,setName]=useState(""),[selected,setSelected]=useState<SavedSimulation|null>(null),[saved,setSaved]=useState(p.saved);
 const [notice,setNotice]=useState(""),[status,setStatus]=useState("Borrador sincronizado"),[dark,setDark]=useState(false),[deleteConfirm,setDeleteConfirm]=useState(false),[busy,start]=useTransition();
 const [libraryOpen,setLibraryOpen]=useState(false);
 const libraryRef=useRef<HTMLDetailsElement>(null),nameRef=useRef<HTMLInputElement>(null);
 const openLibrary=()=>{setLibraryOpen(true);requestAnimationFrame(()=>{libraryRef.current?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});nameRef.current?.focus({preventScroll:true});});};
 const revision=useRef(p.draftRevision),queue=useRef(Promise.resolve()),lastQueued=useRef(JSON.stringify(p.initial)),conflict=useRef(false);
 useEffect(()=>{try{setDark(localStorage.getItem("hc-theme")==="dark"||(localStorage.getItem("hc-theme")===null&&matchMedia("(prefers-color-scheme: dark)").matches));}catch{}},[]);
 const checked=useMemo(()=>{try{return {result:calculateSimulation(input),error:""};}catch{return {result:null,error:"Revisa las cantidades y las retenciones. No pueden superar el importe a cobrar."};}},[input]);
 useEffect(()=>{
  const snapshot=JSON.stringify(input);if(snapshot===lastQueued.current||!checked.result||conflict.current)return;
  setStatus("Cambios sin guardar");
  const timer=setTimeout(()=>start(()=>{
   lastQueued.current=snapshot;
   queue.current=queue.current.then(async()=>{
    if(conflict.current)return;setStatus("Guardando borrador…");
    try{const result=await draft(p.workspaceId,input,revision.current);if(result.ok){revision.current=result.revision;setStatus("Borrador sincronizado");}else{conflict.current=true;setStatus("Borrador sin sincronizar. Recarga para recuperar el estado del servidor.");setNotice(result.error);}}
    catch{setStatus("Sin conexión. Tus cambios aún no están guardados.");}
   });
  }),900);return()=>clearTimeout(timer);
 },[input,checked.result,p.workspaceId]);
 const update=<K extends keyof SimulationInput>(key:K,value:SimulationInput[K])=>{setInput(old=>({...old,[key]:value,...(key==="worked"?{billed:Math.min(old.billed,Number(value))}:{})}));setDeleteConfirm(false);};
 const number=(key:NumericKey,label:string,options:{max?:number;step?:string;hint?:string}={})=><label>{label}<input aria-label={label} type="number" min="0" max={options.max??1e12} step={options.step??"0.01"} value={input[key]} onChange={e=>update(key,e.target.value===""?0:e.target.valueAsNumber)}/>{options.hint&&<small>{options.hint}</small>}</label>;
 const check=(key:"recharge"|"deduct"|"credit"|"allPaid",label:string)=><label className={s.checkbox}><input type="checkbox" checked={input[key]} onChange={e=>update(key,e.target.checked)}/>{label}</label>;
 const reset=()=>{setInput({...defaultSimulation});setSelected(null);setName("");setDeleteConfirm(false);setNotice("");};
 const persist=()=>start(async()=>{setNotice("");try{const result=await save(p.workspaceId,{...(selected?{id:selected.id,revision:selected.revision}:{}),name,input});if(!result.ok){setNotice(result.error);return;}setSelected(result.simulation);setName(result.simulation.name);setSaved(old=>[result.simulation,...old.filter(x=>x.id!==result.simulation.id)]);setNotice("Simulación guardada.");}catch{setNotice("No se pudo conectar. La simulación no se guardó.");}});
 const destroy=()=>{if(!selected)return;if(!deleteConfirm){setDeleteConfirm(true);return;}start(async()=>{try{const result=await remove(p.workspaceId,selected.id,selected.revision);if(!result.ok){setNotice(result.error);return;}setSaved(old=>old.filter(x=>x.id!==selected.id));reset();setNotice("Simulación eliminada.");}catch{setNotice("No se pudo eliminar. Inténtalo nuevamente.");}});};
 const c=checked.result, courtesy=input.worked?Math.round((1-input.billed/input.worked)*100):0;
 const rows=(items:[string,string|null|undefined][])=>items.map(([label,value])=><div className={s.financialRow} key={label}><span>{label}</span><strong>{money(value)}</strong></div>);
 const toggleTheme=()=>{setDark(!dark);try{localStorage.setItem("hc-theme",dark?"light":"dark");}catch{}};
 const copy=async()=>{if(!c)return;try{await navigator.clipboard.writeText(`Honorarios: ${money(c.fees)}\nCargos recuperados: ${money(c.charge)}\nSubtotal: ${money(c.subtotal)}\nIVA: ${money(c.vat)}\nISR retenido: ${money(c.retIsr)}\nIVA retenido: ${money(c.retVat)}\nTotal: ${money(c.total)}`);setNotice("Desglose copiado.");}catch{setNotice("El navegador no permitió copiar. Selecciona el desglose para copiarlo.");}};
 return <WorkspaceShell workspaceId={p.workspaceId} workspaceName={p.workspaceName} superadmin={p.superadmin} canSwitch={p.canSwitch} active="simulator" title="Simulador de honorarios">
 <ToastNotice message={notice} tone={["Simulación guardada.","Simulación eliminada.","Desglose copiado."].includes(notice)?"success":"error"}/><details className={`${s.panel} ${s.library}`} ref={libraryRef} open={libraryOpen} onToggle={e=>setLibraryOpen(e.currentTarget.open)}><summary>Simulaciones guardadas <span>{saved.length}</span><small>{status}</small></summary><div className={s.panelHeader}><h2 id="scenarios-title">Simulaciones</h2><button className={s.secondary} onClick={reset} disabled={busy}><Plus size={16}/>Nueva</button></div><div className={s.scenarios}><label>Nombre del proyecto<input ref={nameRef} maxLength={100} placeholder="Ej. Sitio web del cliente" value={name} onChange={e=>setName(e.target.value)}/></label><label>Cargar simulación<select aria-label="Cargar simulación" value={selected?.id??""} onChange={e=>{const found=saved.find(x=>x.id===e.target.value);if(found){setSelected(found);setName(found.name);setInput(found.input);setDeleteConfirm(false);setNotice("");}else{setSelected(null);setName("");}}}><option value="">Borrador actual</option>{saved.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label><button onClick={persist} disabled={busy||!name.trim()||!c}>Guardar</button><button className={s.danger} onClick={destroy} disabled={busy||!selected}>{deleteConfirm?"Confirmar eliminación":"Eliminar"}</button></div><p className={s.hint}>{saved.length} guardadas · <span role="status" aria-live="polite">{status}</span></p>{deleteConfirm&&<button className={s.textButton} onClick={()=>setDeleteConfirm(false)}>Cancelar eliminación</button>}{notice&&<p role="status" className={s.notice}>{notice}</p>}<ImportSimulations workspaceId={p.workspaceId} onImported={setSaved}/></details>
 {checked.error&&<p role="alert" className={s.error}>{checked.error}</p>}
 <div className={s.grid}><section className={s.panel}><div className={s.panelHeader}><h2>Tu tiempo</h2><button className={s.textButton} onClick={()=>setInput({...defaultSimulation})}><RotateCcw size={14}/>Restablecer</button></div>
 <div className={s.rangeField}><div>{number("worked","Horas trabajadas",{max:10000,step:"0.25"})}</div><input aria-label="Ajustar horas trabajadas" type="range" min="0" max={Math.max(160,input.worked||0)} step="0.25" value={input.worked} onChange={e=>update("worked",Number(e.target.value))}/></div>
 <div className={s.rangeField}><div>{number("billed","Horas a cobrar",{max:input.worked,step:"0.25"})}</div><input aria-label="Ajustar horas a cobrar" type="range" min="0" max={input.worked||0} step="0.25" value={input.billed} onChange={e=>update("billed",Number(e.target.value))}/></div>
 <p className={s.courtesy}>{courtesy}% de cortesía · {input.worked} horas reales, {input.billed} cobrables</p><div className={s.two}>{number("rate","Tarifa por hora · sin IVA")}<label>Periodo fiscal<input type="month" value={input.period} onChange={e=>update("period",e.target.value)}/></label></div>
 <details className={s.advanced}><summary>Costos y cargos recurrentes <small>{money(c?.charge)} al cliente</small></summary><div className={s.two}>{number("qty","Licencias (cantidad)",{max:100000,step:"1"})}{number("unit","Precio unitario sin IVA")}{number("extraCharge","Otros cargos al cliente sin IVA")}{number("extraCost","Otros gastos pagados sin IVA")}</div>
 <div className={s.checks}>{check("recharge","Recuperar licencias al costo en la factura")}{check("deduct","Gastos deducibles para ISR (supuesto)")}{check("credit","IVA de licencias y gastos acreditable (supuesto)")}</div></details>
 <details className={s.advanced}><summary>Opciones fiscales y acumulados</summary><div className={s.two}>{number("costVat","IVA de los gastos (%)",{max:100})}{number("vat","IVA de la operación (%)",{max:100})}</div><label>Retenciones aplicables<select value={input.retMode} onChange={e=>update("retMode",e.target.value as SimulationInput["retMode"])}><option value="none">Sin retenciones</option><option value="professional">Persona moral · servicio profesional</option><option value="manual">Personalizadas</option></select></label>{input.retMode==="manual"&&<div className={s.two}>{number("retIsr","Retención ISR (% del subtotal)",{max:100,step:"0.000001"})}{number("retVat","Retención (% del IVA)",{max:100,step:"0.000001"})}</div>}<p className={s.hint}>Confirma el tratamiento según tu servicio y receptor. La opción profesional aplica 10% de ISR y ⅔ del IVA.</p><div className={s.two}>{number("prevIncome","Ingresos cobrados anteriores del año")}{number("prevDed","Deducciones anteriores del año")}{number("prevPaid","ISR provisional pagado anteriormente")}{number("prevRet","ISR retenido anteriormente")}{number("loss","PTU y pérdidas fiscales aplicables")}{number("prevVat","IVA a favor anterior aplicable")}</div>{check("allPaid","Simular cobro y pago completos dentro del mes")}<p className={s.hint}>Esta simulación no registra pagos ni emite CFDI. Los acumulados deben incluir las demás operaciones del periodo.</p></details></section>
 <div className={s.results}><section className={`${s.panel} ${s.resultPanel}`}><span className={s.eyebrow}>RESULTADO DE LA SIMULACIÓN</span><h2>Tu cuenta, clara.</h2><div className={s.hero}><small>TOTAL A COBRAR · MXN</small><strong key={c?.total}>{money(c?.total)}</strong><span>{input.vat}% de IVA · {Number(c?.retIsr)||Number(c?.retVat)?"Con retenciones":"Sin retenciones"}</span></div>
 <div className={s.net}><span>Disponible estimado</span><strong key={c?.net}>{money(c?.net)}</strong><small>Después de gastos, impuestos y reserva.</small></div>
 <div className={s.quickSummary}>{rows([["Honorarios",c?.fees],["Cargos al cliente",c?.charge],["Cortesía comercial",c?.courtesy]])}</div>
 <details className={s.advanced}><summary>Ver desglose del cobro</summary>{rows([["Honorarios",c?.fees],["Cargos recuperados",c?.charge],["Subtotal",c?.subtotal],["IVA trasladado",c?.vat],["ISR retenido",c?.retIsr==null?null:(c.retIsr==="0.00"?"0.00":"-"+c.retIsr)],["IVA retenido",c?.retVat==null?null:(c.retVat==="0.00"?"0.00":"-"+c.retVat)],["Total a cobrar",c?.total]])}</details>
 <details className={s.advanced}><summary>Impuestos y reserva <small>{input.reserve}% de reserva</small></summary>{rows([["Gastos pagados con IVA",c?.costPaid],["IVA acreditable",c?.credit],["IVA a enterar estimado",c?.vatDue],...(Number(c?.vatBalance)<0?[["IVA a favor estimado",c?.vatBalance?.replace("-","")??null] as [string,string]]:[]),["Utilidad antes de ISR",c?.profit],["ISR provisional a pagar",c?.provisional],["Reserva adicional para ISR anual",c?.reserveExtra]])}<label className={s.reserve}>Reserva total de ISR sobre utilidad <strong>{input.reserve}%</strong><input aria-label="Reserva total de ISR" type="range" min="0" max="100" step="1" value={input.reserve} onChange={e=>update("reserve",Number(e.target.value))}/></label></details>
 <p className={s.hint}>{!input.allPaid?"Sin estimación fiscal: requiere cobros y pagos efectivos.":!input.period.startsWith("2026-")?"Tarifa de ISR no disponible para ese año. No se extrapola 2026.":"Estimación del régimen general de actividad empresarial y profesional; no aplica RESICO ni integra nómina."}</p>
 <button className={s.wide} onClick={copy} disabled={!c}><Copy size={16}/>Copiar desglose</button><button className={`${s.wide} ${s.secondary}`} onClick={openLibrary}>Guardar simulación</button>
 </section></div></div>
<footer className={s.footer}><Check size={14}/>Hora Clara · Las simulaciones guardadas pertenecen a este espacio.</footer>
 </WorkspaceShell>;
}

