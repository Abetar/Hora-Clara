import { requireUser } from "@/lib/access";
import AccountShell from "@/components/account-shell";
import PasswordForm from "./password-form";
export default async function Page() { await requireUser(true); return <AccountShell narrow title="Tu contraseña" description="Elige una contraseña nueva. Al guardar, volverás a iniciar sesión."><PasswordForm /></AccountShell>; }
