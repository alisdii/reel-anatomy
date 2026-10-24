// Make an account the owner, an admin, or a regular user.
//
// Usage:  npm run set-role -- <email> <owner|admin|user>

import { adminClient, fail, findUserByEmail } from "./supabase-admin.js";

const [email, role] = process.argv.slice(2);
if (!email || !["owner", "admin", "user"].includes(role)) fail("Usage: npm run set-role -- <email> <owner|admin|user>");

const db = adminClient();
const user = await findUserByEmail(db, email);
if (!user) fail(`No account with the email ${email}. Sign up first.`);

const { error } = await db.from("profiles").update({ role }).eq("id", user.id);
if (error) fail(`Couldn't change the role: ${error.message}. Did you run supabase/admin.sql?`);
console.log(`✔ ${email} is now ${role}`);
