"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { Loader2 } from "lucide-react";
import { setAccountCookie } from "@/lib/cookies";
import { ErrorMessage } from "../components/ui/error-message";
import { TopBar } from "@/components/TopBar";

export default function Register() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/register", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Registration failed");
      }

      setAccountCookie(data.accountNumber);
      router.push("/setup");
    } catch (error) {
      console.error("Detailed registration error:", error);
      setError(error instanceof Error ? error.message : "failed to register");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col">
      <TopBar 
        logoLink="/"
      />

      <div className="flex-1 flex flex-col items-center justify-center pt-[100px] px-10 pb-10">
        <div className="p-6 shadow max-w-md w-full">
          <div className="space-y-4">
            <div className="text-center">
              <h1 className="text-2xl">register</h1>
            </div>
            <ErrorMessage message={error} />
            <Button
              className="w-full"
              onClick={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "generate number"
              )}
            </Button>
            <div className="text-center text-sm text-muted-foreground">
              have an account? <Link href="/login">login</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
