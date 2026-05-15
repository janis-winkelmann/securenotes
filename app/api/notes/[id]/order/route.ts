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
    const { id } = context.params;
    const account = await getAccountFromCookie();
    if (!account) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { data: existingNote, error: noteError } = await supabase
      .from("notes")
      .select("*")
      .eq("id", id)
      .eq("user_id", account.id)
      .single();

    if (noteError) {
      console.error("Error fetching note:", noteError);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    if (!existingNote) {
      return new NextResponse("Not found", { status: 404 });
    }

    const { direction } = await request.json();
    const isUp = direction === "up";

    let notesQuery = supabase
      .from("notes")
      .select("id, order, folder_id")
      .eq("user_id", account.id);

    let foldersQuery = supabase
      .from("folders")
      .select("id, order, parent_id")
      .eq("user_id", account.id);

    if (existingNote.folder_id === null) {
      notesQuery = notesQuery.is("folder_id", null);
      foldersQuery = foldersQuery.is("parent_id", null);
    } else {
      notesQuery = notesQuery.eq("folder_id", existingNote.folder_id);
      foldersQuery = foldersQuery.eq("parent_id", existingNote.folder_id);
    }

    const [notesResult, foldersResult] = await Promise.all([
      notesQuery,
      foldersQuery,
    ]);

    if (notesResult.error) {
      console.error("Error fetching notes:", notesResult.error);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    if (foldersResult.error) {
      console.error("Error fetching folders:", foldersResult.error);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    const allItems = [
      ...(notesResult.data || []).map((n) => ({ ...n, type: "note" as const })),
      ...(foldersResult.data || []).map((f) => ({ ...f, type: "folder" as const })),
    ].sort((a, b) => a.order - b.order);

    const currentIndex = allItems.findIndex(
      (item) => item.type === "note" && item.id === existingNote.id
    );

    if (currentIndex === -1) {
      console.error("Note not found in combined results:", {
        noteId: existingNote.id,
        items: allItems.map((i) => `${i.type}:${i.id}`),
      });
      return new NextResponse("Note not found", { status: 400 });
    }

    const targetIndex = isUp ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= allItems.length) {
      return new NextResponse(null, { status: 204 });
    }

    const targetItem = allItems[targetIndex];

    if (targetItem.type === "note") {
      await Promise.all([
        supabase.from("notes").update({ order: targetItem.order }).eq("id", existingNote.id),
        supabase.from("notes").update({ order: existingNote.order }).eq("id", targetItem.id)
      ]);
      
    } else {
      const [noteError, folderError] = await Promise.all([
        supabase.from("notes").update({ order: targetItem.order }).eq("id", existingNote.id),
        supabase.from("folders").update({ order: existingNote.order }).eq("id", targetItem.id)
      ]);

      if (noteError || folderError) {
        console.error("Error updating orders:", { noteError, folderError });
        return new NextResponse("Internal Server Error", { status: 500 });
      }
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Unexpected error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
