"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import { Loader2 } from "lucide-react";
import { setAccountCookie } from "@/lib/cookies";
import { ErrorMessage } from "../components/ui/error-message";
import { TopBar } from "@/components/TopBar";

export default function Login() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!/^\d{16}$/.test(accountNumber)) {
      setError("Account number must be exactly 16 digits");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ accountNumber }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Login failed");
      }

      setAccountCookie(accountNumber);
      router.push("/dashboard");
    } catch (error) {
      console.error("Error logging in:", error);
      setError(error instanceof Error ? error.message : "failed to login");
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
            <h1 className="text-2xl text-center">login</h1>
            <form onSubmit={handleSubmit} className="space-y-2">
              <ErrorMessage message={error} />
              <Input
                ref={inputRef}
                type="text"
                placeholder="account number"
                value={accountNumber}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 16);
                  setAccountNumber(value);
                }}
                required
                className="h-10 px-4"
                pattern="\d{16}"
                inputMode="numeric"
                maxLength={16}
              />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "login"
                )}
              </Button>
            </form>
            <div className="text-center text-sm text-muted-foreground">
              need an account? <Link href="/register">register</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
