import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const migration = await readFile(new URL("../migrations/0006_admin_deletion_reservation.sql", import.meta.url), "utf8");

function database() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE account_deletion_intents (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, firebase_uid TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE, expires_at INTEGER NOT NULL,
    consumed_at INTEGER, created_at INTEGER NOT NULL
  );`);
  db.exec(migration);
  return db;
}

test("only one unconsumed administrator deletion reservation can exist", () => {
  const db = database();
  const insert = db.prepare("INSERT INTO account_deletion_intents (id,user_id,firebase_uid,token_hash,expires_at,created_at,admin_lock) VALUES (?,?,?,?,?,?,?)");
  insert.run("a","u1","f1","h1",2000,1000,1);
  assert.throws(() => insert.run("b","u2","f2","h2",2000,1000,1), /UNIQUE constraint failed/);
  db.close();
});

test("ordinary user deletion intents do not take the administrator reservation", () => {
  const db = database();
  const insert = db.prepare("INSERT INTO account_deletion_intents (id,user_id,firebase_uid,token_hash,expires_at,created_at,admin_lock) VALUES (?,?,?,?,?,?,?)");
  insert.run("a","u1","f1","h1",2000,1000,1);
  insert.run("b","u2","f2","h2",2000,1000,0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM account_deletion_intents WHERE consumed_at IS NULL").get().n, 2);
  db.close();
});

test("reservation becomes available after the previous intent is consumed", () => {
  const db = database();
  const insert = db.prepare("INSERT INTO account_deletion_intents (id,user_id,firebase_uid,token_hash,expires_at,created_at,admin_lock) VALUES (?,?,?,?,?,?,?)");
  insert.run("a","u1","f1","h1",2000,1000,1);
  db.prepare("UPDATE account_deletion_intents SET consumed_at=1100 WHERE id='a'").run();
  insert.run("b","u2","f2","h2",2000,1100,1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM account_deletion_intents WHERE admin_lock=1 AND consumed_at IS NULL").get().n, 1);
  db.close();
});

test("administrator reservation flag accepts only zero or one", () => {
  const db = database();
  assert.throws(() => db.prepare("INSERT INTO account_deletion_intents (id,user_id,firebase_uid,token_hash,expires_at,created_at,admin_lock) VALUES ('x','u','f','h',2000,1000,2)").run(), /CHECK constraint failed/);
  db.close();
});
