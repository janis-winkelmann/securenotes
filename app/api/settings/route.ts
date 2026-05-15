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
      .select("settings")
      .eq("account_number", accountNumber)
      .single();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(
      user.settings || {
        mobile_padding: "1x",
        desktop_padding: "1x",
      }
    );
  } catch (error) {
    console.error("Error getting settings:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to get settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { mobile_padding, desktop_padding } = await request.json();
    const cookieStore = await cookies();
    const accountNumber = cookieStore.get("accountNumber")?.value;

    if (!accountNumber) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const validPaddings = ["0.5x", "1x", "2x"];
    if (
      !validPaddings.includes(mobile_padding) ||
      !validPaddings.includes(desktop_padding)
    ) {
      return NextResponse.json(
        { error: "Invalid padding value" },
        { status: 400 }
      );
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        settings: {
          mobile_padding,
          desktop_padding,
        },
      })
      .eq("account_number", accountNumber);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update settings",
      },
      { status: 500 }
    );
  }
}
