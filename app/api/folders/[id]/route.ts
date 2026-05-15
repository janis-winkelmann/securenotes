import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAccountFromCookie } from "@/lib/auth";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export async function DELETE(
  request: Request,
  context: any
): Promise<Response> {
  const account = await getAccountFromCookie();
  if (!account) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const id = context.params.id;

  const { data: existingFolder } = await supabase
    .from("folders")
    .select("*")
    .eq("id", id)
    .eq("user_id", account.id)
    .single();

  if (!existingFolder) {
    return new NextResponse("Not found", { status: 404 });
  }

  const { error: notesError } = await supabase
    .from("notes")
    .delete()
    .eq("folder_id", id);

  if (notesError) {
    console.error("Error deleting notes:", notesError);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  const { error: folderError } = await supabase
    .from("folders")
    .delete()
    .eq("id", id);

  if (folderError) {
    console.error("Error deleting folder:", folderError);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}

export async function PUT(
  request: Request,
  context: any
): Promise<Response> {
  const account = await getAccountFromCookie();
  if (!account) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const id = context.params.id;

  const { data: existingFolder } = await supabase
    .from("folders")
    .select("*")
    .eq("id", id)
    .eq("user_id", account.id)
    .single();

  if (!existingFolder) {
    return new NextResponse("Not found", { status: 404 });
  }

  const data = await request.json();

  const { data: folder, error } = await supabase
    .from("folders")
    .update({
      encrypted_title: data.encrypted_title,
      color: data.color,
      icon: data.icon,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating folder:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  return NextResponse.json(folder);
}

export async function GET(
  request: Request,
  context: any
): Promise<Response> {
  const account = await getAccountFromCookie();
  if (!account) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const id = context.params.id;

  const { data: folder, error } = await supabase
    .from("folders")
    .select("*")
    .eq("id", id)
    .eq("user_id", account.id)
    .single();

  if (error) {
    console.error("Error fetching folder:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  if (!folder) {
    return new NextResponse("Not found", { status: 404 });
  }

  return NextResponse.json(folder);
}
