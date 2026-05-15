"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Copy, Check } from "lucide-react";
import { removeAccountCookie } from "@/lib/cookies";
import { ErrorMessage } from "../components/ui/error-message";

interface SetupFormProps {
  initialStep: "copy_id" | "set_password";
  accountNumber: string;
}

export function SetupForm({ initialStep, accountNumber }: SetupFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(initialStep);
  const [countdown, setCountdown] = useState(5);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (step === "set_password") {
      inputRef.current?.focus();
    }
  }, [step]);

  const formatAccountNumber = (number: string) => {
    return number.match(/.{1,4}/g)?.join(" ") || number;
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 500);
  };

  const handleContinueToPassword = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/setup/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ step: "set_password" }),
      });

      if (!response.ok) {
        throw new Error("Failed to save progress");
      }

      setStep("set_password");
    } catch (error) {
      console.error("Error saving progress:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async () => {
    if (!password) return;
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/set_password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const data = await response.json();
        if (response.status === 401) {
          removeAccountCookie();
          router.push("/login");
          return;
        }
        throw new Error(data.error || "Failed to set password");
      }

      await fetch("/api/setup/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ step: "finished" }),
      });

      router.push("/dashboard");
    } catch (error) {
      console.error("Error setting password:", error);
      setError(
        error instanceof Error ? error.message : "Failed to set password"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {step === "copy_id" ? (
        <>
          <h1 className="text-2xl text-center">save your account id</h1>
          <p className="text-sm text-muted-foreground text-center">
            write it down. if you lose it, the account is unrecoverable.
          </p>
          <div className="flex items-center p-3 bg-border/50 relative">
            <p className="text-lg text-foreground flex-1 text-center">
              {formatAccountNumber(accountNumber)}
            </p>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              className="shrink-0 absolute right-2"
            >
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
          <Button
            className="w-full"
            onClick={handleContinueToPassword}
            disabled={loading || countdown > 0}
          >
            {countdown > 0 ? `continue in ${countdown}s` : "continue"}
          </Button>
        </>
      ) : (
        <>
          <h1 className="text-2xl text-center">set encryption password</h1>
          <p className="text-sm text-muted-foreground text-center">
            this password will be used to encrypt your notes. make it as strong
            as possible.
          </p>
          <ErrorMessage message={error} />
          <Input
            ref={inputRef}
            type="password"
            placeholder="encryption password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 px-4"
          />
          <Input
            type="password"
            placeholder="confirm encryption password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-10 px-4"
          />
          <Button
            className="w-full"
            onClick={handleSetPassword}
            disabled={
              loading ||
              !password ||
              !confirmPassword ||
              password !== confirmPassword
            }
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "set password"
            )}
          </Button>
        </>
      )}
    </div>
  );
}
