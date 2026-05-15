import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabase } from "@/lib/server/supabase";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const accountNumber = cookieStore.get("accountNumber")?.value;

    if (!accountNumber) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { data: user } = await supabase
      .from("users")
      .select("setup_step")
      .eq("account_number", accountNumber)
      .single();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ step: user.setup_step });
  } catch (error) {
    console.error("Error getting setup progress:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to get setup progress",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { step } = await request.json();
    const cookieStore = await cookies();
    const accountNumber = cookieStore.get("accountNumber")?.value;

    if (!accountNumber) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    if (!["copy_id", "set_password", "finished"].includes(step)) {
      return NextResponse.json({ error: "Invalid step" }, { status: 400 });
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({ setup_step: step })
      .eq("account_number", accountNumber);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating setup progress:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update setup progress",
      },
      { status: 500 }
    );
  }
}
