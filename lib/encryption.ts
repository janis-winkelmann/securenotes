import {
  pbkdf2Sync,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "crypto";

export function generateKeyFromPassword(password: string): string {
  const fixedSalt = "notes-fixed-salt";
  const key = pbkdf2Sync(password, fixedSalt, 100000, 32, "sha256");
  return key.toString("hex");
}

export function encryptData(
  data: string,
  keyString: string
): { encrypted: string; iv: string } {
  const key = Buffer.from(keyString, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  let encrypted = cipher.update(data, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  return {
    encrypted: encrypted + authTag.toString("hex"),
    iv: iv.toString("hex"),
  };
}

export function decryptData(
  encryptedData: string,
  iv: string,
  keyString: string
): string {
  const key = Buffer.from(keyString, "hex");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "hex"));

  const authTag = Buffer.from(encryptedData.slice(-32), "hex");
  const encryptedContent = encryptedData.slice(0, -32);

  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedContent, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

export function encryptObject<T extends Record<string, string | null>>(
  obj: T,
  keyString: string
): {
    [K in keyof T]: T[K] extends string
    ? { encrypted: string; iv: string }
    : T[K];
  } {
  const encrypted = {} as {
    [K in keyof T]: T[K] extends string
    ? { encrypted: string; iv: string }
    : T[K];
  };

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      const encryptedValue = encryptData(value, keyString);
      Object.assign(encrypted, { [key]: encryptedValue });
    } else {
      Object.assign(encrypted, { [key]: value });
    }
  }

  return encrypted;
}

export function decryptObject<
  T extends Record<string, { encrypted: string; iv: string } | null>
>(
  obj: T,
  keyString: string
): {
    [K in keyof T]: T[K] extends { encrypted: string; iv: string }
    ? string
    : T[K];
  } {
  const decrypted = {} as {
    [K in keyof T]: T[K] extends { encrypted: string; iv: string }
    ? string
    : T[K];
  };

  for (const [key, value] of Object.entries(obj)) {
    if (
      value &&
      typeof value === "object" &&
      "encrypted" in value &&
      "iv" in value
    ) {
      const decryptedValue = decryptData(value.encrypted, value.iv, keyString);
      Object.assign(decrypted, { [key]: decryptedValue });
    } else {
      Object.assign(decrypted, { [key]: value });
    }
  }

  return decrypted;
}
