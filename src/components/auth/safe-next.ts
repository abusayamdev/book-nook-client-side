/**
 * Return a safe "next" redirect target for after login.
 *
 * Only same-site absolute paths are accepted (e.g. "/my-books").
 * Anything else — external URLs ("https://evil.com"), protocol-relative
 * URLs ("//evil.com") or empty values — falls back to the home page.
 * This prevents the `?next=` parameter from being used as an open redirect.
 */
export function getSafeNext(raw: string | null): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw
  }
  return "/"
}
