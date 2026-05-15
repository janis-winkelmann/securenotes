import { NextResponse } from "next/server";
import { supabase } from "@/lib/server/supabase";
import crypto from "crypto";

const ACCOUNT_NUMBER_LENGTH = 16;

function generateSecureAccountNumber(length: number) {
  let accountNumber = "";
  while (accountNumber.length < length) {
    const digit = crypto.randomInt(0, 10).toString();
    accountNumber += digit;
  }

  return accountNumber;
}

export async function POST() {
  try {
    const accountNumber = generateSecureAccountNumber(ACCOUNT_NUMBER_LENGTH);

    const { error } = await supabase
      .from("users")
      .insert([
        {
          account_number: accountNumber,
          setup_step: "copy_id",
        },
      ])
      .select();

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ accountNumber });
  } catch (error) {
    console.error("Detailed error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}
