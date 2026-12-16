import "./globals.css";
import {cookies} from "next/headers";
import {ThemeProvider} from "@/components/theme-provider";
export const metadata={title:"Hora Clara",description:"Tu tiempo, tus cuentas, en orden."};
export default async function Layout({children}:{children:React.ReactNode}){const preference=(await cookies()).get("hc-theme")?.value;const theme=preference==="dark"?"dark":"light";return <html lang="es" data-theme={theme} suppressHydrationWarning><body><ThemeProvider initialTheme={theme}>{children}</ThemeProvider></body></html>;}
