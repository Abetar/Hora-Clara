import { argon2id, hash } from "argon2";
import { z } from "zod";
export const passwordSchema = z.string().min(14).max(128);
export function hashPassword(value: string) {
  return hash(passwordSchema.parse(value), { type: argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
}
