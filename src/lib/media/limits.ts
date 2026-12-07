import {
  ACCEPTED_AUDIO_TYPES,
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  ACCEPTED_ZIP_TYPES,
  MAX_AUDIO_SIZE_MB,
  MAX_IMAGE_SIZE_MB,
  MAX_VIDEO_SIZE_MB,
  MAX_ZIP_SIZE_MB,
  type MediaType,
} from "@/types/media";

export const LIMITS = {
  image: {
    maxSizeBytes: MAX_IMAGE_SIZE_MB * 1024 * 1024,
    maxSizeMb: MAX_IMAGE_SIZE_MB,
    acceptedTypes: ACCEPTED_IMAGE_TYPES,
    accept: "image/jpeg,image/png,image/webp,image/gif",
  },
  audio: {
    maxSizeBytes: MAX_AUDIO_SIZE_MB * 1024 * 1024,
    maxSizeMb: MAX_AUDIO_SIZE_MB,
    acceptedTypes: ACCEPTED_AUDIO_TYPES,
    accept: "audio/mpeg,audio/wav",
  },
  video: {
    maxSizeBytes: MAX_VIDEO_SIZE_MB * 1024 * 1024,
    maxSizeMb: MAX_VIDEO_SIZE_MB,
    acceptedTypes: ACCEPTED_VIDEO_TYPES,
    accept: "video/mp4,video/webm,video/quicktime",
  },
  zip: {
    maxSizeBytes: MAX_ZIP_SIZE_MB * 1024 * 1024,
    maxSizeMb: MAX_ZIP_SIZE_MB,
    acceptedTypes: ACCEPTED_ZIP_TYPES,
    accept: "application/zip,application/x-zip-compressed,application/x-zip,application/octet-stream",
  },
} as const satisfies Record<MediaType, object>;

export function validateFile(file: File): { valid: boolean; error?: string } {
  const isImage = ACCEPTED_IMAGE_TYPES.includes(file.type);
  const isAudio = ACCEPTED_AUDIO_TYPES.includes(file.type);
  const isVideo = ACCEPTED_VIDEO_TYPES.includes(file.type);
  const isZip   = ACCEPTED_ZIP_TYPES.includes(file.type);

  if (!isImage && !isAudio && !isVideo && !isZip) {
    return { valid: false, error: "Unsupported file type. Use JPG, PNG, WebP, GIF, MP3, WAV, MP4, WebM, or MOV." };
  }

  const limit = isImage ? LIMITS.image : isAudio ? LIMITS.audio : isVideo ? LIMITS.video : LIMITS.zip;
  if (file.size > limit.maxSizeBytes) {
    return { valid: false, error: `File too large. Max size is ${limit.maxSizeMb}MB.` };
  }

  return { valid: true };
}

export function getMediaType(file: File): MediaType {
  if (ACCEPTED_IMAGE_TYPES.includes(file.type)) return "image";
  if (ACCEPTED_AUDIO_TYPES.includes(file.type)) return "audio";
  if (ACCEPTED_VIDEO_TYPES.includes(file.type)) return "video";
  return "zip";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
