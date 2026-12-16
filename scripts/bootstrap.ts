import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { hashPassword, passwordSchema } from "../src/lib/password";
import { z } from "zod";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
async function main() {
 const email = z.email().parse(process.env.BOOTSTRAP_ADMIN_EMAIL).trim().toLowerCase();
 const passwordHash = await hashPassword(passwordSchema.parse(process.env.BOOTSTRAP_ADMIN_PASSWORD));
 await db.$transaction(async tx => {
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(4291023)`;
   if (await tx.user.count() !== 0) throw new Error("Bootstrap permitido únicamente en una base sin usuarios.");
   const user = await tx.user.create({ data: { email, passwordHash, superadmin: true, mustChangePassword: true } });
   const workspace = await tx.workspace.create({ data: { name: "Mi espacio" } });
   await tx.membership.create({ data: { userId: user.id, workspaceId: workspace.id, role: "ADMIN" } });
   await tx.auditEvent.create({ data: { actorId: user.id, action: "BOOTSTRAP", targetId: user.id } });
 });
 console.info("Bootstrap completado. Retira BOOTSTRAP_ADMIN_PASSWORD del entorno.");
}
main().catch(() => { console.error("Bootstrap fallido. Verifica el entorno y que la base no tenga usuarios."); process.exitCode = 1; }).finally(() => db.$disconnect());
