"use client";
import {createContext,useContext,useEffect,useState} from "react";
type Theme="light"|"dark";
const Context=createContext<{theme:Theme;toggleTheme:()=>void}>({theme:"light",toggleTheme:()=>{}});
export function ThemeProvider({children,initialTheme}:{children:React.ReactNode;initialTheme:Theme}){
 const [theme,setTheme]=useState<Theme>(initialTheme);
 const apply=(value:Theme,persist=false)=>{setTheme(value);document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value;if(persist){try{localStorage.setItem("hc-theme",value);}catch{}document.cookie=`hc-theme=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol==="https:"?"; Secure":""}`;}};
 useEffect(()=>{let choice:string|null=null;try{choice=localStorage.getItem("hc-theme");}catch{}const media=matchMedia("(prefers-color-scheme: dark)");const selected=choice==="dark"||choice==="light"?choice:document.cookie.match(/(?:^|; )hc-theme=(light|dark)/)?.[1];apply(selected==="dark"||selected==="light"?selected:media.matches?"dark":"light");const storage=(event:StorageEvent)=>{if(event.key==="hc-theme"&&(event.newValue==="light"||event.newValue==="dark"))apply(event.newValue);};const system=()=>{try{if(localStorage.getItem("hc-theme"))return;}catch{}apply(media.matches?"dark":"light");};window.addEventListener("storage",storage);media.addEventListener("change",system);return()=>{window.removeEventListener("storage",storage);media.removeEventListener("change",system);};},[]);
 return <Context.Provider value={{theme,toggleTheme:()=>apply(theme==="light"?"dark":"light",true)}}>{children}</Context.Provider>;
}
export const useTheme=()=>useContext(Context);
