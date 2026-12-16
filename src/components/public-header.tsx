import Link from "next/link";
import {Clock3} from "lucide-react";
import ThemeToggle from "./theme-toggle";
export default function PublicHeader(){return <header className="hc-public-header"><Link className="hc-wordmark" href="/"><span><Clock3 size={20}/></span>Hora Clara</Link><nav aria-label="Navegación principal"><Link href="/#como-funciona">Cómo funciona</Link><Link href="/privacy">Privacidad</Link><ThemeToggle/><Link className="hc-linkbutton" href="/app">Entrar a Hora Clara</Link></nav></header>;}
