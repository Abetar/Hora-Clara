"use client";
import {Sun,Moon} from "lucide-react";
import {useTheme} from "./theme-provider";
export default function ThemeToggle(){const{theme,toggleTheme}=useTheme();return <button type="button" className="hc-theme-toggle" onClick={toggleTheme} aria-label={theme==="dark"?"Activar modo claro":"Activar modo oscuro"} title="Cambiar apariencia">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button>;}
