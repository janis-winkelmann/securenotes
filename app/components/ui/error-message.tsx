"use client";

import { cn } from "@/lib/utils";

interface ErrorMessageProps {
  message: string;
  className?: string;
}

export function ErrorMessage({ message, className }: ErrorMessageProps) {
  if (!message) return null;

  return <div className={cn("text-sm text-accent", className)}>{message}</div>;
}

export default ErrorMessage;
