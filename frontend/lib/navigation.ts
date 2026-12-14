/** Only app-relative destinations may be restored after authentication. */
export function safeAppDestination(
  value: string | null | undefined,
): string | null {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020\u007f]/.test(value)
  )
    return null;
  try {
    const url = new URL(value, "https://app.invalid");
    if (url.origin !== "https://app.invalid") return null;
    let path = url.pathname;
    for (let i = 0; i < 2; i++) path = decodeURIComponent(path);
    if (
      path.startsWith("//") ||
      /[\\\u0000-\u0020\u007f]/.test(path) ||
      /^\/(login|api|_next)(\/|$)/.test(path)
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
export function getPostLoginDestination(
  mobile: boolean,
  requested?: string | null,
) {
  return safeAppDestination(requested) ?? (mobile ? "/songs" : "/");
}
