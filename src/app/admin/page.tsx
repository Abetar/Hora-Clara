import Link from "next/link";
import { requireSuperadmin } from "@/lib/access";
import { db } from "@/lib/db";
import AdminForm from "./admin-form";
export const dynamic = "force-dynamic";
export default async function Page() {
 await requireSuperadmin();
 const [users, workspaces, events, memberships] = await Promise.all([
  db.user.findMany({ select: { id: true, email: true, active: true, superadmin: true }, orderBy: { createdAt: "desc" } }),
  db.workspace.findMany({ select: { id: true, name: true } }),
  db.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  db.membership.findMany({ include: { user: { select: { email: true } }, workspace: { select: { name: true } } } })
 ]);
 return <main><Link href="/">← Espacios</Link><h1>Administración global</h1><p>Usuarios y accesos. Los datos financieros requieren acceso explícito al espacio.</p>
 <section className="panel"><h2>Crear usuario</h2><AdminForm><input type="hidden" name="action" value="create" /><label>Correo<input name="email" type="email" maxLength={254} required /></label></AdminForm></section>
 <section className="panel"><h2>Cuentas</h2><div className="scroll"><table><thead><tr><th>Usuario</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{users.map(u => <tr key={u.id}><td>{u.email}{u.superadmin && <small> · Superadministrador</small>}</td><td>{u.active ? "Activa" : "Inactiva"}</td><td><AdminForm><input type="hidden" name="userId" value={u.id}/><label>Operación<select name="action"><option value="revoke">Revocar sesiones</option>{!u.superadmin && <><option value="toggle">{u.active ? "Desactivar" : "Activar"}</option><option value="reset">Generar contraseña temporal</option></>}</select></label></AdminForm></td></tr>)}</tbody></table></div></section>
 <section className="panel"><h2>Crear espacio</h2><AdminForm><input type="hidden" name="action" value="workspace"/><label>Nombre<input name="name" maxLength={100} required/></label></AdminForm></section>
 <section className="panel"><h2>Asignar acceso</h2><AdminForm><input type="hidden" name="action" value="membership"/><label>Usuario<select name="userId" required>{users.map(u=><option key={u.id} value={u.id}>{u.email}</option>)}</select></label><label>Espacio<select name="workspaceId" required>{workspaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><label>Permiso<select name="role"><option value="OPERATOR">Operativo</option><option value="ADMIN">Administrador del espacio</option><option value="REMOVE">Retirar acceso</option></select></label></AdminForm><ul>{memberships.map(m=><li key={m.userId+m.workspaceId}>{m.user.email} · {m.workspace.name} · {m.role}</li>)}</ul></section>
 <section className="panel"><h2>Actividad reciente</h2><div className="scroll"><table><thead><tr><th>Fecha UTC</th><th>Acción</th><th>Actor</th><th>Recurso</th></tr></thead><tbody>{events.map(e=><tr key={e.id}><td>{e.createdAt.toISOString()}</td><td>{e.action}</td><td>{e.actorId}</td><td>{e.targetId}</td></tr>)}</tbody></table></div></section></main>;
}
