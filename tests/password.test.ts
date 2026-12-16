import { test } from "node:test";
import assert from "node:assert/strict";
import { verify } from "argon2";
import { hashPassword, passwordSchema } from "../src/lib/password";
test("password constraints reject short and excessive inputs", () => {
 assert.equal(passwordSchema.safeParse("short").success, false);
 assert.equal(passwordSchema.safeParse("x".repeat(129)).success, false);
 assert.equal(passwordSchema.safeParse("x".repeat(14)).success, true);
});
test("Argon2id uses independent salts and rejects an incorrect password", async () => {
 const value = "test-only-generated-" + crypto.randomUUID();
 const first = await hashPassword(value); const second = await hashPassword(value);
 assert.match(first, /^\$argon2id\$v=19\$m=65536,t=3,p=1\$/);
 assert.notEqual(first, second); assert.equal(first.includes(value), false);
 assert.equal(await verify(first, value), true);
 assert.equal(await verify(first, value + "wrong"), false);
});
