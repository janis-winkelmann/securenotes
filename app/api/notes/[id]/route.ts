import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAccountFromCookie } from "@/lib/auth";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export async function PUT(
  request: Request,
  context: any
): Promise<Response> {
  try {
    const account = await getAccountFromCookie();
    if (!account) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const id = context.params.id;
    const data = await request.json();

    const { data: existingNote } = await supabase
      .from("notes")
      .select("*")
      .eq("id", id)
      .eq("user_id", account.id)
      .single();

    if (!existingNote) {
      return new NextResponse("Not found", { status: 404 });
    }

    const { data: note, error } = await supabase
      .from("notes")
      .update({
        ...(Object.prototype.hasOwnProperty.call(data, "encrypted_title") && {
          encrypted_title: data.encrypted_title,
        }),
        ...(Object.prototype.hasOwnProperty.call(data, "encrypted_content") && {
          encrypted_content: data.encrypted_content,
        }),
        ...(Object.prototype.hasOwnProperty.call(data, "color") && { color: data.color }),
        ...(Object.prototype.hasOwnProperty.call(data, "icon") && { icon: data.icon }),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating note:", error);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    return NextResponse.json(note);
  } catch (error) {
    console.error("Unexpected error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: any
): Promise<Response> {
  try {
    const account = await getAccountFromCookie();
    if (!account) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const id = context.params.id;

    const { data: existingNote } = await supabase
      .from("notes")
      .select("*")
      .eq("id", id)
      .eq("user_id", account.id)
      .single();

    if (!existingNote) {
      return new NextResponse("Not found", { status: 404 });
    }

    const { error } = await supabase.from("notes").delete().eq("id", id);

    if (error) {
      console.error("Error deleting note:", error);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Unexpected error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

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

    const { data: note, error } = await supabase
      .from("notes")
      .select("*")
      .eq("id", id)
      .eq("user_id", account.id)
      .single();

    if (error) {
      console.error("Error fetching note:", error);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    if (!note) {
      return new NextResponse("Not found", { status: 404 });
    }

    return NextResponse.json(note);
  } catch (error) {
    console.error("Unexpected error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
