/** Only allow same-origin absolute paths as post-login redirects. */
export function getSafeNext(raw: string | null): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw
  }
  return "/"
}
