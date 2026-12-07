// All crypto runs in the browser via Web Crypto API — key never touches the server

const ALG = { name: "AES-GCM", length: 256 } as const;
const IV_LENGTH = 12; // 96-bit IV recommended for AES-GCM

export async function generateKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(ALG, true, ["encrypt", "decrypt"]);
}

export async function keyToBase64(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey("raw", key);
  const bytes = new Uint8Array(raw);
  let str = "";
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]!);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

export async function keyFromBase64(b64: string): Promise<CryptoKey> {
  const normalized = b64.replace(/-/g, "+").replace(/_/g, "/");
  const raw = Uint8Array.from(atob(normalized), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", raw, ALG, false, ["decrypt"]);
}

export async function encryptFile(file: File, key: CryptoKey): Promise<Blob> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const plaintext = await file.arrayBuffer();
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);

  // Prepend IV to ciphertext so the recipient can extract it
  const out = new Uint8Array(IV_LENGTH + ciphertext.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(ciphertext), IV_LENGTH);
  return new Blob([out], { type: "application/octet-stream" });
}

export async function decryptBlob(encrypted: ArrayBuffer, key: CryptoKey): Promise<ArrayBuffer> {
  const iv = encrypted.slice(0, IV_LENGTH);
  const ciphertext = encrypted.slice(IV_LENGTH);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(iv) }, key, ciphertext);
}
