// Next dev forwards Node flags to child processes. Load the CMS profile before Next reads .env.local.
process.loadEnvFile(".env.supabase");
if (
  process.env.NEXT_PUBLIC_LOCAL_DEMO !== "false" ||
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
) throw Error("Check apps/admin/.env.supabase");
require("next/dist/bin/next");
