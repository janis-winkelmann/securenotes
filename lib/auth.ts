import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export async function getAccountFromCookie() {
  const cookieStore = await cookies();
  const accountNumber = cookieStore.get("accountNumber")?.value;
  if (!accountNumber) return null;

  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("account_number", accountNumber)
    .single();

  return user;
}
