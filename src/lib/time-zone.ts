/**
 * Workspace time zones (US-019). Times are stored in UTC; founders enter and read
 * them in the workspace's zone, whatever zone their browser or the server is in.
 * Pure and client-safe. Text is assembled from parts so the server and the
 * browser always render the same string.
 */

/** A real IANA time zone, as known to this runtime. */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const safeZone = (tz: string | null | undefined) => (tz && isValidTimeZone(tz) ? tz : "UTC");

function partsIn(d: Date, timeZone: string): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
}

/** "2026-12-14T09:00", the value a datetime-local input uses. */
export function toLocalInput(d: Date, timeZone: string): string {
  const p = partsIn(d, safeZone(timeZone));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** How far ahead of UTC the zone is at this instant, in milliseconds. */
function offsetAt(instant: number, timeZone: string): number {
  const minute = Math.floor(instant / 60_000) * 60_000;
  return Date.parse(`${toLocalInput(new Date(minute), timeZone)}:00Z`) - minute;
}

/**
 * The instant a wall-clock time ("2026-12-14T09:00") names in a zone; null when
 * it is not a time. When clocks go back, the first of the two is used; a time
 * skipped when clocks go forward moves on by the skipped hour.
 */
export function zonedToUtc(local: string, timeZone: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const tz = safeZone(timeZone);
  const asUtc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  const day = 24 * 3600_000;
  const before = asUtc - offsetAt(asUtc - day, tz);
  const after = asUtc - offsetAt(asUtc + day, tz);
  const match = [before, after].find((t) => toLocalInput(new Date(t), tz) === local);
  return new Date(match ?? before);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "14 Dec 2026, 09:00" in the zone. */
export function formatInZone(d: Date | string, timeZone: string | null | undefined): string {
  const p = partsIn(new Date(d), safeZone(timeZone));
  return `${Number(p.day)} ${MONTHS[Number(p.month) - 1]} ${p.year}, ${p.hour}:${p.minute}`;
}

/** "Today, 09:00", "Tomorrow, 09:00" or "14 Dec, 09:00", by the zone's own calendar day. */
export function formatDayInZone(d: Date | null | undefined, timeZone: string | null | undefined, now: Date = new Date()): string {
  if (!d) return "";
  const tz = safeZone(timeZone);
  const [date, time] = toLocalInput(d, tz).split("T");
  const today = toLocalInput(now, tz).slice(0, 10);
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 24 * 3600_000).toISOString().slice(0, 10);
  if (date === today) return `Today, ${time}`;
  if (date === tomorrow) return `Tomorrow, ${time}`;
  const [, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}, ${time}`;
}
