import { hashPassword, uuid } from "../src/lib/security";
import { getDb, withTx } from "../src/lib/db";
const email = process.env.ADMIN_EMAIL || "";
const password = process.env.ADMIN_PASSWORD || "";
console.log("Admin create script");
