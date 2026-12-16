import "server-only";
import { redirect, notFound } from "next/navigation";
import { currentUser } from "./auth";
import { db } from "./db";
export async function requireUser(allowTemporary = false) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !allowTemporary) redirect("/password");
  return user;
}
export async function requireSuperadmin() {
  const user = await requireUser();
  if (!user.superadmin) notFound();
  return user;
}
export async function requireWorkspace(workspaceId: string, admin = false) {
  const user = await requireUser();
  const membership = await db.membership.findUnique({ where: { userId_workspaceId: { userId: user.id, workspaceId } } });
  if (!membership || (admin && membership.role !== "ADMIN")) notFound();
  return { user, membership };
}
