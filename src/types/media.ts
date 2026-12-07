export type MediaType = "image" | "audio" | "video" | "zip";

export type ExpiryOption = "1h" | "6h" | "24h" | "3d" | "7d";

export interface MediaRecord {
  allow_download: boolean;
  single_recipient: boolean;
  viewed_at: string | null;
  viewer_token: string | null;
  id: string;
  user_id: string | null;
  type: MediaType;
  original_name: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  file_hash: string;
  share_token: string;
  expires_at: string;
  deleted_at: string | null;
  created_at: string;
}

export interface ExpiryConfig {
  label: string;
  value: ExpiryOption;
  ms: number;
}

export const EXPIRY_OPTIONS: ExpiryConfig[] = [
  { label: "1 hour",   value: "1h",  ms: 1000 * 60 * 60 },
  { label: "6 hours",  value: "6h",  ms: 1000 * 60 * 60 * 6 },
  { label: "24 hours", value: "24h", ms: 1000 * 60 * 60 * 24 },
  { label: "3 days",   value: "3d",  ms: 1000 * 60 * 60 * 24 * 3 },
  { label: "7 days",   value: "7d",  ms: 1000 * 60 * 60 * 24 * 7 },
];

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const ACCEPTED_AUDIO_TYPES = ["audio/mpeg", "audio/wav", "audio/webm", "audio/ogg", "audio/mp4"];
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const ACCEPTED_ZIP_TYPES   = ["application/zip", "application/x-zip-compressed", "application/x-zip", "application/octet-stream"];

export const MAX_IMAGE_SIZE_MB = 10;
export const MAX_AUDIO_SIZE_MB = 25;
export const MAX_VIDEO_SIZE_MB = 200;
export const MAX_ZIP_SIZE_MB   = 100;
