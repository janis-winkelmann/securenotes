import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SecureNotes",
  description: "A blazingly fast e2ee note taking app.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased dark">{children}</body>
    </html>
  );
}
