/// <reference types="vite/client" />

// Explicit declarations so dot access (import.meta.env.VITE_X) is allowed
// despite `noPropertyAccessFromIndexSignature`. Dot access is REQUIRED in
// client.ts — Vite can only statically replace dot-notation env reads at
// build time; bracket access survives into the bundle as `undefined`.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_SUPABASE_PROJECT_ID: string;
}
