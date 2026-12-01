// Creates an active member with a login. Run it through add-member.ps1, which asks for the password.
import { createClient } from "@supabase/supabase-js";

const email = (process.env.MEMBER_EMAIL ?? "").trim().toLowerCase();
const name = (process.env.MEMBER_NAME ?? "").trim();
const password = process.env.MEMBER_PASSWORD ?? "";

function stop(message) {
  console.error(message);
  process.exitCode = 1;
}

async function run() {
  if (!/^\S+@\S+\.\S+$/.test(email)) return stop("That email doesn't look right. Nothing was created.");
  if (!name) return stop("A name is needed. Nothing was created.");
  if (password.length < 8) return stop("The password needs at least 8 characters. Nothing was created.");

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });

  const { data: existing } = await db.from("members").select("id").eq("email", email).maybeSingle().throwOnError();
  if (existing) return stop("A member with this email already exists. Nothing was changed.");

  // An existing login (for example the admin) is never given a new password here.
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) {
    return stop(
      error.code === "email_exists"
        ? "This email already has a login. Use another email. Nothing was changed."
        : `Could not create the login: ${error.message}`,
    );
  }

  const { error: memberError } = await db.from("members").insert({ full_name: name, email, user_id: data.user.id });
  if (memberError) {
    await db.auth.admin.deleteUser(data.user.id); // don't leave a login without a member
    return stop(`Could not create the member: ${memberError.message}`);
  }

  console.log("Member created. Sign in at /account/login with that email and password.");
}

await run();
