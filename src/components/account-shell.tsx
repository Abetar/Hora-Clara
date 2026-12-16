import Link from "next/link";
import {Clock3} from "lucide-react";
import ThemeToggle from "./theme-toggle";
export default function AccountShell({children,title,description,narrow=false}:{children:React.ReactNode;title:string;description?:string;narrow?:boolean}){
 return <div className="hc-account-page"><header className="hc-account-header"><Link className="hc-wordmark" href="/"><span><Clock3 size={20}/></span>Hora Clara</Link><ThemeToggle/></header><main className={`hc-account-main ${narrow?"hc-account-narrow":""}`}><div className="hc-page-heading"><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}<footer className="hc-public-footer" style={{marginTop:48}}><Link href="/privacy">Aviso de privacidad</Link></footer></main></div>;
}
