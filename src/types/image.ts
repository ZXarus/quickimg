export type Plan = "free" | "pro";

export type ImageStatus = "pending" | "done" | "failed";

export interface Profile {
  id: string;
  email: string;
  plan: Plan;
  stripe_customer_id: string | null;
  created_at: string;
}

export interface ImageRecord {
  id: string;
  user_id: string;
  original_name: string;
  original_size: number;
  original_format: string;
  processed_size: number | null;
  processed_format: string | null;
  storage_path: string;
  share_token: string | null;
  share_expires_at: string | null;
  status: ImageStatus;
  transform_options: TransformOptions | null;
  created_at: string;
  expires_at: string | null;
}

export interface TransformOptions {
  format?: "jpeg" | "png" | "webp" | "avif";
  quality?: number;
  width?: number;
  height?: number;
  fit?: "cover" | "contain" | "fill" | "inside" | "outside";
  stripMetadata?: boolean;
}
