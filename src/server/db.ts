import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { readConfig } from "./config";
import { migrations, type Migration } from "./migrations";

export type Database = DatabaseSync;

/** Applies pending migrations, each in its own transaction. Returns the ids applied. */
export function migrate(db: Database, list: readonly Migration[] = migrations): number[] {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at INTEGER NOT NULL
  ) STRICT`);
  const applied = new Set(
    db
      .prepare("SELECT id FROM schema_migrations")
      .all()
      .map((row) => Number(row.id)),
  );
  const done: number[] = [];
  for (const migration of [...list].sort((a, b) => a.id - b.id)) {
    if (applied.has(migration.id)) continue;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(migration.sql);
      db.prepare("INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)").run(
        migration.id,
        migration.name,
        Date.now(),
      );
      db.exec("COMMIT");
      done.push(migration.id);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  return done;
}

/** Opens a database (":memory:" for tests) and brings its schema up to date. */
export function openDatabase(file: string): Database {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;");
  migrate(db);
  return db;
}

let shared: Database | null = null;

/** The application database, in DATA_DIR/arcade.sqlite. */
export function getDb(): Database {
  shared ??= openDatabase(path.join(readConfig().dataDir, "arcade.sqlite"));
  return shared;
}

/** For tests: drops the shared connection so the next getDb() reopens. */
export function closeDb(): void {
  shared?.close();
  shared = null;
}
