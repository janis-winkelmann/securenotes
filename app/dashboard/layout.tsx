import { Suspense } from "react";
import { LoadingOverlay } from "@/components/LoadingOverlay";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<LoadingOverlay />}>{children}</Suspense>;
}
