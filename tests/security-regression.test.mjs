import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("administrator reservation schema allows only one pending admin deletion", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE account_deletion_intents (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, firebase_uid TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL,
      consumed_at INTEGER, created_at INTEGER NOT NULL
    );
  `);
  db.exec(await read("migrations/0006_admin_deletion_reservation.sql"));
  const insert = db.prepare("INSERT INTO account_deletion_intents (id,user_id,firebase_uid,token_hash,expires_at,created_at,admin_lock) VALUES (?,?,?,?,?,?,?)");
  insert.run("a","u1","f1","h1",2000,1000,1);
  assert.throws(() => insert.run("b","u2","f2","h2",2000,1000,1), /UNIQUE constraint failed/);
  insert.run("c","u3","f3","h3",2000,1000,0);
  db.prepare("UPDATE account_deletion_intents SET consumed_at=1100 WHERE id='a'").run();
  insert.run("d","u4","f4","h4",2000,1100,1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM account_deletion_intents WHERE admin_lock=1 AND consumed_at IS NULL").get().n, 1);
  db.close();
});

test("administrator preparation reserves only admin deletion intents", async () => {
  const source = await read("functions/api/auth/account/prepare-delete.ts");
  assert.match(source, /profile\.role === "admin" \? 1 : 0/);
  assert.match(source, /admin_lock=1 AND consumed_at IS NULL/);
  assert.match(source, /Another administrator deletion is already in progress/);
});

test("administrator finalization requires reservation and another active admin", async () => {
  const source = await read("functions/api/auth/account/finalize-delete.ts");
  assert.match(source, /account_deletion_intents\.admin_lock=1/);
  assert.match(source, /other\.role='admin' AND other\.status='active'/);
  assert.match(source, /consumed_at=\?/);
});

test("Firebase token verification pins issuer, audience and RS256", async () => {
  const source = await read("functions/lib/firebase.ts");
  assert.match(source, /algorithms: \["RS256"\]/);
  assert.match(source, /issuer: `https:\/\/securetoken\.google\.com\/\$\{projectId\}`/);
  assert.match(source, /audience: projectId/);
  assert.match(source, /requiredClaims: \["sub", "iat", "exp", "auth_time"\]/);
  assert.match(source, /maxTokenAge: "1h"/);
});

test("admin deletion audit event is part of the D1 cleanup batch", async () => {
  const source = await read("functions/api/admin/users.ts");
  const batchStart = source.indexOf("await env.DB.batch([", source.indexOf("onRequestDelete"));
  const audit = source.indexOf('"admin.user.deleted"', batchStart);
  const batchEnd = source.indexOf("]);", batchStart);
  assert.ok(batchStart >= 0 && audit > batchStart && audit < batchEnd);
});

test("pending self-deletion keeps controls disabled after Firebase identity deletion", async () => {
  const source = await read("static/account-delete.js");
  assert.match(source, /if \(!firebaseDeleted \|\| deletionFinalized\)/);
});
