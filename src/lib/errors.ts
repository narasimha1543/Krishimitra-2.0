/**
 * Farmer-friendly error messages.
 *
 * Engines throw translation keys (e.g. "err.area") and Supabase/server
 * functions throw technical strings. This helper shows the translated message
 * for known keys and the generic fallback for anything technical, so no raw
 * API error ever reaches the farmer.
 */
export function friendlyError(
  error: unknown,
  translate: (key: string) => string,
  fallback: string,
): string {
  if (error instanceof Error) {
    const translated = translate(error.message);
    // `translate` returns the key itself when it does not know it.
    if (translated !== error.message) return translated;
  }
  return fallback;
}
