import { findActiveDestination } from "@/components/app-nav";

/**
 * Where a product switch should land.
 *
 * Switching products should not throw away the founder's place in the app.
 * Section roots are safe to preserve; record-level URLs are not, because the
 * record belongs to the previous workspace (and the server must 404 it).
 * Organization/system pages are also sent home: their data is not the newly
 * selected product's.
 */
const NOT_PRODUCT_SCOPED = new Set([
  "/app/organization",
  "/app/settings",
  "/app/workspace",
  "/app/product",
  "/app/connections",
  "/app/usage",
  "/app/credits",
  "/app/activity",
  "/app/autonomy",
  "/app/context",
  "/app/brief",
  "/app/audience",
  "/app/growth",
]);

export function productSwitchPath(pathname: string | null | undefined): string {
  if (!pathname) return "/app";
  const destination = findActiveDestination(pathname);
  if (!destination || destination.href === "/app") return "/app";
  if (NOT_PRODUCT_SCOPED.has(destination.href)) return "/app";
  return destination.href;
}
