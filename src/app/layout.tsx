import "./globals.css";
export const metadata = { title: "Hora Clara", description: "Tu tiempo, tus cuentas, en orden." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
