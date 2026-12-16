import AccountShell from "@/components/account-shell";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock3 } from "lucide-react";
import { requireUser } from "@/lib/access";
import { db } from "@/lib/db";
import { logout } from "../actions";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams: Promise<{ elegir?: string }> }) {
  const user = await requireUser();
  const memberships = await db.membership.findMany({ where: { userId: user.id }, include: { workspace: true } });
  const { elegir } = await searchParams;
  if (memberships.length === 1 && elegir !== "1") redirect(`/w/${memberships[0].workspaceId}`);
  return <AccountShell title="Tus espacios" description="Elige el equipo o negocio en el que quieres trabajar."><nav className="hc-account-nav"><Clock3 aria-hidden="true" /><strong>Hora Clara</strong>{user.superadmin && <Link href="/admin">Administración global</Link>}<Link href="/password">Contraseña</Link><form action={logout}><button>Salir</button></form></nav>{memberships.map(m => <section className="panel" key={m.workspaceId}><Link href={`/w/${m.workspaceId}`}>{m.workspace.name}</Link><p>{m.role === "ADMIN" ? "Administrador" : "Operativo"}</p></section>)}{!memberships.length && <p>Todavía no tienes espacios asignados.</p>}</AccountShell>;
}
