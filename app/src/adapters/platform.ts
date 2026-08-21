// Runtime OS sniff for adapter branching. Tauri webviews report a real
// platform string (MacIntel / Win32 / Linux x86_64); no extra plugin needed.

export const isMac = (
  platform = typeof navigator === "undefined" ? "" : navigator.platform,
  userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent,
): boolean => platform.startsWith("Mac") || /Macintosh/.test(userAgent);
