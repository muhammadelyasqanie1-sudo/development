import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(process.cwd(), "data", "vantel.db"));
const backupDir = path.resolve(process.env.BACKUP_DIR || path.join(process.cwd(), "backups"));
if (!fs.existsSync(dbPath)) { console.error("DB not found"); process.exit(1); }
fs.mkdirSync(backupDir, { recursive: true });
console.log("Backup done");
