import { NextResponse } from "next/server";
import { supabase } from "@/lib/server/supabase";

export async function POST(request: Request) {
  try {
    const { accountNumber } = await request.json();

    if (!/^\d{16}$/.test(accountNumber)) {
      return NextResponse.json(
        { error: "Account number must be exactly 16 digits" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("users")
      .select("account_number")
      .eq("account_number", accountNumber)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json(
        { error: "Invalid account number" },
        { status: 401 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error logging in:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Login failed" },
      { status: 500 }
    );
  }
}
