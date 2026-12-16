"use server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/access";
import { hashPassword, passwordSchema } from "@/lib/password";
import { verify } from "argon2";
import { redirect } from "next/navigation";
import {consumeRateLimit,clearRateLimit} from "@/lib/security/rate-limit";
export async function logout() {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) await db.user.updateMany({ where: { id: session.user.id, sessionVersion: session.user.version }, data: { sessionVersion: { increment: 1 } } });
  redirect("/login");
}
export async function changePassword(_: { error: string }, form: FormData) {
  const user = await requireUser(true);
  const parsed = passwordSchema.safeParse(form.get("password"));
  if (!parsed.success) return { error: "Usa entre 14 y 128 caracteres." };
  if (parsed.data !== form.get("confirmation")) return { error: "Las contraseñas no coinciden." };
  if(!await consumeRateLimit(db,"password-change",user.id,5,900))return {error:"Demasiados intentos. Espera 15 minutos y vuelve a intentarlo."};
  const current = form.get("current");
  if (typeof current !== "string" || current.length > 128 || !await verify(user.passwordHash, current)) return { error: "La contraseña actual no es correcta." };
  if (await verify(user.passwordHash, parsed.data)) return { error: "Elige una contraseña diferente." };
  const passwordHash = await hashPassword(parsed.data);
  await clearRateLimit(db,"password-change",user.id);
  await db.$transaction(async tx => {
    const changed = await tx.user.updateMany({ where: { id: user.id, passwordHash: user.passwordHash, sessionVersion: user.sessionVersion, active: true }, data: { passwordHash, mustChangePassword: false, sessionVersion: { increment: 1 } } });
    if (changed.count !== 1) throw new Error("La sesión cambió. Vuelve a entrar.");
    await tx.auditEvent.create({ data: { actorId: user.id, action: "PASSWORD_CHANGED", targetId: user.id } });
  });
  redirect("/login");
}
