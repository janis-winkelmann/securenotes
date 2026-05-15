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

    const { data: existingUser } = await supabase
      .from("users")
      .select("encryption_password")
      .eq("account_number", accountNumber)
      .single();

    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (existingUser.encryption_password) {
      return NextResponse.json(
        { error: "Password already set" },
        { status: 400 }
      );
    }

    const hashedPassword = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    const { error: updateError } = await supabase
      .from("users")
      .update({ encryption_password: hashedPassword })
      .eq("account_number", accountNumber);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error setting password:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to set password",
      },
      { status: 500 }
    );
  }
}
