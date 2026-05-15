import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardContent } from "../DashboardContent";
import { EncryptionProvider } from "@/contexts/EncryptionContext";

async function getInitialData() {
  const cookieStore = await cookies();
  const accountCookie = cookieStore.get("accountNumber");

  if (!accountCookie?.value) {
    redirect("/login");
  }

  try {
    const baseUrl = process.env.NEXT_PUBLIC_LOCAL_BASE_URL;
    const [foldersRes, notesRes] = await Promise.all([
      fetch(`${baseUrl}/api/folders`, {
        cache: "no-store",
        headers: {
          Cookie: `accountNumber=${accountCookie.value}`,
        },
      }),
      fetch(`${baseUrl}/api/notes`, {
        cache: "no-store",
        headers: {
          Cookie: `accountNumber=${accountCookie.value}`,
        },
      }),
    ]);

    if (!foldersRes.ok || !notesRes.ok) {
      if (foldersRes.status === 401 || notesRes.status === 401) {
        redirect("/login");
      }
      throw new Error("Failed to fetch data");
    }

    return {
      folders: await foldersRes.json(),
      notes: await notesRes.json(),
    };
  } catch (error) {
    console.error("Error fetching data:", error);

    if (error instanceof Error && error.message.includes("401")) {
      redirect("/login");
    }
    throw error;
  }
}

export default async function DashboardNotePage({ params }: any) {
  const data = await getInitialData();

  return (
    <EncryptionProvider>
      <Suspense>
        <DashboardContent initialData={data} />
      </Suspense>
    </EncryptionProvider>
  );
}
