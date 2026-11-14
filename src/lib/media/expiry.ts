import { EXPIRY_OPTIONS, type ExpiryOption } from "@/types/media";

export function getExpiresAt(expiry: ExpiryOption): Date {
  const option = EXPIRY_OPTIONS.find((o) => o.value === expiry);
  if (!option) throw new Error("Invalid expiry option");
  return new Date(Date.now() + option.ms);
}
