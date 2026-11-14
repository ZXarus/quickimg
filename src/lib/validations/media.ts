import { z } from "zod";
import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_AUDIO_TYPES,
  MAX_IMAGE_SIZE_MB,
  MAX_AUDIO_SIZE_MB,
  type ExpiryOption,
} from "@/types/media";

const EXPIRY_VALUES: [ExpiryOption, ...ExpiryOption[]] = ["1h", "6h", "24h", "3d", "7d"];

export const uploadSchema = z.object({
  expiry: z.enum(EXPIRY_VALUES),
  mimeType: z.string().refine(
    (t) => [...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_AUDIO_TYPES].includes(t),
    { message: "Unsupported file type" }
  ),
  fileSize: z.number().positive().refine((size) => {
    return size <= MAX_AUDIO_SIZE_MB * 1024 * 1024;
  }, { message: "File exceeds maximum allowed size" }),
});

export type UploadInput = z.infer<typeof uploadSchema>;
