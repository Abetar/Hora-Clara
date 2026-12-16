"use server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireSuperadmin } from "@/lib/access";
import { hashPassword } from "@/lib/password";
import { db } from "@/lib/db";
import {consumeRateLimit} from "@/lib/security/rate-limit";
type State = { error: string; temporary?: string; success?: string };
const input = z.discriminatedUnion("action", [
 z.object({ action: z.literal("create"), email: z.email().max(254).transform(v => v.trim().toLowerCase()) }),
 z.object({ action: z.enum(["toggle", "reset", "revoke"]), userId: z.string().cuid() }),
 z.object({ action: z.literal("workspace"), name: z.string().trim().min(1).max(100) }),
 z.object({ action: z.literal("membership"), userId: z.string().cuid(), workspaceId: z.string().cuid(), role: z.enum(["ADMIN", "OPERATOR", "REMOVE"]) })
]);
export async function manage(_: State, form: FormData): Promise<State> {
 const actor = await requireSuperadmin();
 const parsed = input.safeParse(Object.fromEntries(form));
 if (!parsed.success) return { error: "Revisa los campos requeridos." };
 if(!await consumeRateLimit(db,"admin-change",actor.id,30,300))return {error:"Demasiadas operaciones. Espera unos minutos y vuelve a intentarlo."};
 const value = parsed.data;
 let temporary: string | undefined; let passwordHash: string | undefined;
 if (value.action === "create" || value.action === "reset") { temporary = randomBytes(18).toString("base64url"); passwordHash = await hashPassword(temporary); }
 try {
  await db.$transaction(async tx => {
   await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${actor.id} FOR UPDATE`;
   const current = await tx.user.findUniqueOrThrow({ where: { id: actor.id } });
   if (!current.active || !current.superadmin || current.mustChangePassword || current.sessionVersion !== actor.sessionVersion) throw new Error("AUTH");
   let targetId: string = actor.id;
   if (value.action === "create") {
     const user = await tx.user.create({ data: { email: value.email, passwordHash: passwordHash!, mustChangePassword: true } }); targetId = user.id;
   } else if (value.action === "workspace") {
     const workspace = await tx.workspace.create({ data: { name: value.name } }); targetId = workspace.id;
   } else if (value.action === "membership") {
     targetId = value.workspaceId + ":" + value.userId;
     if (value.role === "REMOVE") await tx.membership.deleteMany({ where: { userId: value.userId, workspaceId: value.workspaceId } });
     else await tx.membership.upsert({ where: { userId_workspaceId: { userId: value.userId, workspaceId: value.workspaceId } }, create: { userId: value.userId, workspaceId: value.workspaceId, role: value.role }, update: { role: value.role } });
   } else {
     const target = await tx.user.findUniqueOrThrow({ where: { id: value.userId } }); targetId = target.id;
     if (target.superadmin && value.action !== "revoke") throw new Error("PROTECTED");
     await tx.user.update({ where: { id: target.id }, data: { sessionVersion: { increment: 1 }, ...(value.action === "toggle" ? { active: !target.active } : {}), ...(value.action === "reset" ? { passwordHash: passwordHash!, mustChangePassword: true } : {}) } });
   }
   await tx.auditEvent.create({ data: { actorId: actor.id, action: value.action.toUpperCase(), targetId } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
 } catch { return { error: "No fue posible completar la operación. Revisa duplicados, permisos y referencias, o vuelve a intentarlo." }; }
 revalidatePath("/admin"); revalidatePath("/app"); return { error: "", temporary,success:"Cambios administrativos guardados." };
}
