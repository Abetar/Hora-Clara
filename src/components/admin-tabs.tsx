"use client";
import {useRef,useState} from "react";
export default function AdminTabs({tabs}:{tabs:{id:string;label:string;content:React.ReactNode}[]}){
 const [active,setActive]=useState(tabs[0].id),buttons=useRef<(HTMLButtonElement|null)[]>([]);
 return <><div className="hc-tabs" role="tablist" aria-label="Administración">{tabs.map((tab,i)=><button key={tab.id} ref={el=>{buttons.current[i]=el;}} role="tab" id={`tab-${tab.id}`} aria-selected={active===tab.id} aria-controls={`panel-${tab.id}`} tabIndex={active===tab.id?0:-1} onClick={()=>setActive(tab.id)} onKeyDown={event=>{let next=i;if(event.key==="ArrowRight")next=(i+1)%tabs.length;else if(event.key==="ArrowLeft")next=(i-1+tabs.length)%tabs.length;else if(event.key==="Home")next=0;else if(event.key==="End")next=tabs.length-1;else return;event.preventDefault();setActive(tabs[next].id);buttons.current[next]?.focus();}}>{tab.label}</button>)}</div><section role="tabpanel" tabIndex={0} id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="hc-tab-panel">{tabs.find(t=>t.id===active)?.content}</section></>;
}
