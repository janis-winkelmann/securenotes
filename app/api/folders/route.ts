import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export async function GET() {
  const cookieStore = await cookies();
  const accountNumber = cookieStore.get("accountNumber")?.value;
  if (!accountNumber) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("account_number", accountNumber)
    .single();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { data: folders, error } = await supabase
    .from("folders")
    .select("*")
    .eq("user_id", user.id)
    .order("order", { ascending: true });

  if (error) {
    console.error("Error fetching folders:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  return NextResponse.json(folders);
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const accountNumber = cookieStore.get("accountNumber")?.value;
  if (!accountNumber) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("account_number", accountNumber)
    .single();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const data = await request.json();

  let notesQuery = supabase
    .from("notes")
    .select("order")
    .eq("user_id", user.id);

  let foldersQuery = supabase
    .from("folders")
    .select("order")
    .eq("user_id", user.id);

  if (data.parent_id === null) {
    notesQuery = notesQuery.is("folder_id", null);
    foldersQuery = foldersQuery.is("parent_id", null);
  } else {
    notesQuery = notesQuery.eq("folder_id", data.parent_id);
    foldersQuery = foldersQuery.eq("parent_id", data.parent_id);
  }

  const [notesResult, foldersResult] = await Promise.all([
    notesQuery,
    foldersQuery,
  ]);

  if (notesResult.error) {
    console.error("Error fetching existing notes:", notesResult.error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  if (foldersResult.error) {
    console.error("Error fetching existing folders:", foldersResult.error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  const existingOrders = [
    ...(notesResult.data || []).map((n) => n.order),
    ...(foldersResult.data || []).map((f) => f.order),
  ];

  const maxOrder = existingOrders.reduce(
    (max, order) => (order > max ? order : max),
    -1
  );
  const newOrder = maxOrder + 1;

  const { data: folder, error } = await supabase
    .from("folders")
    .insert([{ ...data, user_id: user.id, order: newOrder }])
    .select()
    .single();

  if (error) {
    console.error("Error creating folder:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  return NextResponse.json(folder);
}
