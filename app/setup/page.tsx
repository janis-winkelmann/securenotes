import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/server/supabase";
import { SetupForm } from "./SetupForm";
import { TopBar } from "@/components/TopBar";

export default async function SetupPage() {
  const cookieStore = await cookies();
  const accountNumber = cookieStore.get("accountNumber")?.value;

  if (!accountNumber) {
    redirect("/login");
  }

  const { data: user } = await supabase
    .from("users")
    .select("setup_step")
    .eq("account_number", accountNumber)
    .single();

  if (!user) {
    redirect("/login");
  }

  if (user.setup_step === "finished") {
    redirect("/dashboard");
  }

  const step = user.setup_step === "set_password" ? "set_password" : "copy_id";

  return (
    <main className="min-h-screen flex flex-col">
      <TopBar 
        logoLink="/"
      />

      <div className="flex-1 flex flex-col items-center justify-center pt-[100px] px-10 pb-10">
        <div className="p-6 shadow max-w-md w-full">
          <SetupForm initialStep={step} accountNumber={accountNumber} />
        </div>
      </div>
    </main>
  );
}
