const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatMatchDate(dateStr: string): string {
  if (!dateStr || dateStr === "TBA") return "Date TBA";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(monthIdx) || Number.isNaN(day) || !MONTHS_SHORT[monthIdx]) {
    return dateStr;
  }
  return `${MONTHS_SHORT[monthIdx]} ${day}, ${year}`;
}

export function formatMatchDateShort(dateStr: string): string {
  if (!dateStr || dateStr === "TBA") return "TBA";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(monthIdx) || Number.isNaN(day) || !MONTHS_SHORT[monthIdx]) {
    return dateStr;
  }
  return `${MONTHS_SHORT[monthIdx]} ${day}`;
}

export function formatMatchTime(timeStr: string): string {
  if (!timeStr || timeStr === "TBA") return "Time TBA";
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function padMatchNumber(num: number): string {
  return String(num).padStart(2, "0");
}

export function formatBowlingFigure(entry: {
  wickets: number;
  runs?: number;
  overs?: string;
  maidens?: number;
}): string {
  const core = entry.runs !== undefined ? `${entry.wickets}/${entry.runs}` : `${entry.wickets} wkt`;
  return core;
}
