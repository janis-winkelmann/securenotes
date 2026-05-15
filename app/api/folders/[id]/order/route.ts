import { NextResponse } from "next/server";
import { supabase } from "@/lib/server/supabase";
import { getAccountFromCookie } from "@/lib/auth";

export async function PUT(
  request: Request,
  context: any
): Promise<Response> {
  try {
    const id = context.params.id;
    const account = await getAccountFromCookie();
    if (!account) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { data: existingFolder, error: folderError } = await supabase
      .from("folders")
      .select("*")
      .eq("id", id)
      .eq("user_id", account.id)
      .single();

    if (folderError) {
      console.error("Error fetching folder:", folderError);
      return new NextResponse("Internal Server Error", { status: 500 });
    }

    if (!existingFolder) {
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

    if (existingFolder.parent_id === null) {
      notesQuery = notesQuery.is("folder_id", null);
      foldersQuery = foldersQuery.is("parent_id", null);
    } else {
      notesQuery = notesQuery.eq("folder_id", existingFolder.parent_id);
      foldersQuery = foldersQuery.eq("parent_id", existingFolder.parent_id);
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
      (item) => item.type === "folder" && item.id === existingFolder.id
    );

    if (currentIndex === -1) {
      console.error("Folder not found in combined results:", {
        folderId: existingFolder.id,
        items: allItems.map((i) => `${i.type}:${i.id}`),
      });
      return new NextResponse("Folder not found", { status: 400 });
    }

    const targetIndex = isUp ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= allItems.length) {
      return new NextResponse(null, { status: 204 });
    }

    const targetItem = allItems[targetIndex];

    if (targetItem.type === "folder") {
      const [updateError] = await Promise.all([
        supabase.from("folders").update({ order: targetItem.order }).eq("id", existingFolder.id),
        supabase.from("folders").update({ order: existingFolder.order }).eq("id", targetItem.id)
      ]);

      if (updateError) {
        console.error("Error updating folder orders:", updateError);
        return new NextResponse("Internal Server Error", { status: 500 });
      }
    } else {
      const [folderError, noteError] = await Promise.all([
        supabase.from("folders").update({ order: targetItem.order }).eq("id", existingFolder.id),
        supabase.from("notes").update({ order: existingFolder.order }).eq("id", targetItem.id)
      ]);

      if (folderError || noteError) {
        console.error("Error updating orders:", { folderError, noteError });
        return new NextResponse("Internal Server Error", { status: 500 });
      }
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Unexpected error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
