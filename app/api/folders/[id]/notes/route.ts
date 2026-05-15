import { NextResponse } from "next/server";
import { supabase } from "@/lib/server/supabase";
import { getAccountFromCookie } from "@/lib/auth";

export async function GET(
  request: Request,
  context: any
): Promise<Response> {
  try {
    const account = await getAccountFromCookie();
    if (!account) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const id = context.params.id;

    const { data: notes, error } = await supabase
      .from("notes")
      .select("*")
      .eq("folder_id", id)
      .eq("user_id", account.id);

    if (error) {
      return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(notes || []);
  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}