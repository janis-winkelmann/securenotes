import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardContent } from "./DashboardContent";
import { EncryptionProvider } from "@/contexts/EncryptionContext";
import { LoadingOverlay } from "@/components/LoadingOverlay";

async function DashboardData() {
  const cookieStore = await cookies();
  const accountCookie = cookieStore.get("accountNumber");

  if (!accountCookie?.value) {
    redirect("/login");
  }

  await new Promise((resolve) => setTimeout(resolve, 1000));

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

  const data = {
    folders: await foldersRes.json(),
    notes: await notesRes.json(),
  };

  return (
    <EncryptionProvider>
      <DashboardContent initialData={data} />
    </EncryptionProvider>
  );
}

export default function Dashboard() {
  return (
    <div className="h-[100vh]">
      <Suspense fallback={<LoadingOverlay />}>
        <DashboardData />
      </Suspense>
    </div>
  );
}
