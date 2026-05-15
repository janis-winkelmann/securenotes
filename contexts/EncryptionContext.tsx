"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { generateKeyFromPassword } from "@/lib/encryption";

interface EncryptionContextType {
  key: string | null;
  setEncryptionKey: (password: string) => void;
  clearEncryptionKey: () => void;
}

const EncryptionContext = createContext<EncryptionContextType | null>(null);

export function EncryptionProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState<string | null>(null);

  const setEncryptionKey = useCallback((password: string) => {
    const keyString = generateKeyFromPassword(password);
    setKey(keyString);
  }, []);

  const clearEncryptionKey = useCallback(() => {
    setKey(null);
  }, []);

  return (
    <EncryptionContext.Provider
      value={{
        key,
        setEncryptionKey,
        clearEncryptionKey,
      }}
    >
      {children}
    </EncryptionContext.Provider>
  );
}

export function useEncryption() {
  const context = useContext(EncryptionContext);
  if (!context) {
    throw new Error("useEncryption must be used within an EncryptionProvider");
  }
  return context;
}
