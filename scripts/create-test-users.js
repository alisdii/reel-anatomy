// Create confirmed test accounts (test1..testN@reelanatomy.test), each limited to a few breakdowns.
//
// Usage:  npm run test-users -- [count=5] [limit=5]
// Needs SUPABASE_SERVICE_ROLE_KEY and TEST_USER_PASSWORD in .env. Safe to re-run: existing accounts get their limit reset.

import { adminClient, fail, findUserByEmail } from "./supabase-admin.js";

const count = Number(process.argv[2] ?? 5);
const limit = Number(process.argv[3] ?? 5);
const password = process.env.TEST_USER_PASSWORD;

if (!Number.isInteger(count) || count < 1 || count > 50) fail("count must be a whole number from 1 to 50.");
if (!Number.isInteger(limit) || limit < 0) fail("limit must be a whole number, 0 or more.");
if (!password || password.startsWith("paste-") || password.length < 8) {
  fail("Set TEST_USER_PASSWORD in .env (at least 8 characters).");
}

const db = adminClient();

for (let i = 1; i <= count; i++) {
  const email = `test${i}@reelanatomy.test`;
  let user = await findUserByEmail(db, email);
  if (!user) {
    // The metadata fills the profiles row via the handle_new_user trigger (see supabase/schema.sql).
    const { data, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name: "Test", surname: `User ${i}`, age: 25, phone: `+4474000000${String(i).padStart(2, "0")}` },
    });
    if (error) fail(`Couldn't create ${email}: ${error.message}`);
    user = data.user;
  }
  const { error } = await db.from("profiles").update({ usage_limit: limit, role: "user" }).eq("id", user.id);
  if (error) fail(`Couldn't set the limit for ${email}: ${error.message}. Did you run supabase/admin.sql?`);
  console.log(`✔ ${email}  limit ${limit}`);
}

console.log(`\nLog in with any of these emails and the password in TEST_USER_PASSWORD.`);
