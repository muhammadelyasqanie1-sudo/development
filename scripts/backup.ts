/**
 * Consistent online backup of the SQLite database using VACUUM INTO.
 *
 * Usage: npm run backup
 * Env:   DATABASE_PATH (default ./data/vantel.db), BACKUP_DIR (default ./backups)
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(process.cwd(), "data", "vantel.db"));
const backupDir = path.resolve(process.env.BACKUP_DIR || path.join(process.cwd(), "backups"));

if (!fs.existsSync(dbPath)) {
  console.error(`Error: database file not found at ${dbPath}.`);
  process.exit(1);
}
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(backupDir, `vantel-${stamp}.db`);

let db: DatabaseSync | null = null;
try {
  db = new DatabaseSync(dbPath, { readOnly: true });
  // VACUUM INTO writes a consistent snapshot even if the live database is in WAL mode.
  db.prepare("VACUUM INTO ?").run(target);
  const size = fs.statSync(target).size;
  console.log(`Backup created: ${target} (${(size / 1024).toFixed(1)} KB)`);

  const keep = Number.parseInt(process.env.BACKUP_KEEP || "14", 10) || 14;
  const files = fs
    .readdirSync(backupDir)
    .filter((file) => /^vantel-.*\.db$/.test(file))
    .sort()
    .reverse();
  for (const old of files.slice(keep)) {
    fs.unlinkSync(path.join(backupDir, old));
    console.log(`Removed old backup: ${old}`);
  }
} catch (error) {
  console.error("Backup failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  try {
    db?.close();
  } catch {
    // ignore
  }
}
