import {
  ACCEPTED_AUDIO_TYPES,
  ACCEPTED_IMAGE_TYPES,
  MAX_AUDIO_SIZE_MB,
  MAX_IMAGE_SIZE_MB,
  type MediaType,
} from "@/types/media";

export const LIMITS = {
  image: {
    maxSizeBytes: MAX_IMAGE_SIZE_MB * 1024 * 1024,
    maxSizeMb: MAX_IMAGE_SIZE_MB,
    acceptedTypes: ACCEPTED_IMAGE_TYPES,
    accept: "image/jpeg,image/png,image/webp",
  },
  audio: {
    maxSizeBytes: MAX_AUDIO_SIZE_MB * 1024 * 1024,
    maxSizeMb: MAX_AUDIO_SIZE_MB,
    acceptedTypes: ACCEPTED_AUDIO_TYPES,
    accept: "audio/mpeg,audio/wav",
  },
} as const satisfies Record<MediaType, object>;

export function validateFile(file: File): { valid: boolean; error?: string } {
  const isImage = ACCEPTED_IMAGE_TYPES.includes(file.type);
  const isAudio = ACCEPTED_AUDIO_TYPES.includes(file.type);

  if (!isImage && !isAudio) {
    return { valid: false, error: "Unsupported file type. Use JPG, PNG, WebP, MP3, or WAV." };
  }

  const limit = isImage ? LIMITS.image : LIMITS.audio;
  if (file.size > limit.maxSizeBytes) {
    return { valid: false, error: `File too large. Max size is ${limit.maxSizeMb}MB.` };
  }

  return { valid: true };
}

export function getMediaType(file: File): MediaType {
  return ACCEPTED_IMAGE_TYPES.includes(file.type) ? "image" : "audio";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
