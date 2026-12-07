import { z } from "zod";
import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_AUDIO_TYPES,
  ACCEPTED_VIDEO_TYPES,
  ACCEPTED_ZIP_TYPES,
  MAX_VIDEO_SIZE_MB,
  type ExpiryOption,
} from "@/types/media";

const EXPIRY_VALUES: [ExpiryOption, ...ExpiryOption[]] = ["1h", "6h", "24h", "3d", "7d"];

const ALL_ACCEPTED = [
  ...ACCEPTED_IMAGE_TYPES,
  ...ACCEPTED_AUDIO_TYPES,
  ...ACCEPTED_VIDEO_TYPES,
  ...ACCEPTED_ZIP_TYPES,
];

export const uploadSchema = z.object({
  expiry: z.enum(EXPIRY_VALUES),
  mimeType: z.string().refine(
    (t) => ALL_ACCEPTED.includes(t),
    { message: "Unsupported file type" }
  ),
  fileSize: z.number().positive().refine((size) => {
    return size <= MAX_VIDEO_SIZE_MB * 1024 * 1024;
  }, { message: "File exceeds maximum allowed size" }),
});

export type UploadInput = z.infer<typeof uploadSchema>;
