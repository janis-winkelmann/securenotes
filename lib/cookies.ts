"use client";

export function setAccountCookie(accountNumber: string) {
  document.cookie = `accountNumber=${accountNumber}; path=/; max-age=31536000; SameSite=Lax`;
}

export function removeAccountCookie() {
  document.cookie =
    "accountNumber=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}

export function getAccountCookie(): string | null {
  const match = document.cookie.match(/accountNumber=([^;]+)/);
  return match ? match[1] : null;
}
