/**
 * Redirect sol.new/icons and sol.new/icons/* to https://icons.sol.new
 * while leaving /iconsxyz and every other path alone.
 */
export const TARGET_ORIGIN = "https://icons.sol.new";

export function shouldRedirect(pathname) {
  return pathname === "/icons" || pathname.startsWith("/icons/");
}

/**
 * @param {string | URL} url
 * @returns {string | null} absolute Location, or null if this request must pass through
 */
export function destinationFor(url) {
  const u = typeof url === "string" ? new URL(url) : url;
  if (!shouldRedirect(u.pathname)) return null;
  const rest =
    u.pathname === "/icons" || u.pathname === "/icons/"
      ? "/"
      : u.pathname.slice("/icons".length);
  return `${TARGET_ORIGIN}${rest}${u.search}`;
}
