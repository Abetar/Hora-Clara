import { requireUser } from "@/lib/access";
import PasswordForm from "./password-form";
export default async function Page() { await requireUser(true); return <main className="narrow"><h1>Cambiar contraseña</h1><p>Al guardar, tendrás que iniciar sesión nuevamente.</p><PasswordForm /></main>; }
