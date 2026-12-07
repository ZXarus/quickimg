import "server-only";
// Re-export from admin.ts — single source of truth for the service-role client.
// Both names are kept for backward compatibility with existing imports.
export { createAdminClient as createServiceClient } from "./admin";
