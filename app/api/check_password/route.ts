import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabase } from "@/lib/server/supabase";
import * as argon2 from "argon2";

export async function POST(request: Request) {
  try {
    const { password } = await request.json();
    const cookieStore = await cookies();
    const accountNumber = cookieStore.get("accountNumber")?.value;

    if (!accountNumber) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { data: user } = await supabase
      .from("users")
      .select("encryption_password")
      .eq("account_number", accountNumber)
      .single();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!user.encryption_password) {
      return NextResponse.json({ error: "Password not set" }, { status: 400 });
    }

    const isValid = await argon2.verify(user.encryption_password, password);

    if (!isValid) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error checking password:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to check password",
      },
      { status: 500 }
    );
  }
}
