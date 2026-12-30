export function describeDeviceFromUA(ua: string): string {
  const s = ua.toLowerCase();
  const browser = s.includes("edg/")
    ? "Edge"
    : s.includes("chrome/")
      ? "Chrome"
      : s.includes("firefox/")
        ? "Firefox"
        : s.includes("safari/")
          ? "Safari"
          : "Browser";
  const os = s.includes("windows")
    ? "Windows"
    : s.includes("mac os")
      ? "macOS"
      : s.includes("android")
        ? "Android"
        : s.includes("iphone") || s.includes("ipad")
          ? "iOS"
          : s.includes("linux")
            ? "Linux"
            : "Web";
  return `${browser} (${os})`;
}
