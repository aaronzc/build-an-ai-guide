import badgesPayload from "@/data/badges.json";
import codesPayload from "@/data/codes.json";
import communityFacts from "@/data/community-facts.json";
import passesPayload from "@/data/game-passes.json";
import gamesPayload from "@/data/games.json";
import groupPayload from "@/data/group.json";
import mediaManifest from "@/data/media-manifest.json";

// ── games / group ────────────────────────────────────────────────────────
export type Game = typeof gamesPayload.game;
export type Group = typeof groupPayload.group;
export type GamesPayload = typeof gamesPayload;
export type GroupPayload = typeof groupPayload;

export function getGamesPayload(): GamesPayload {
  return gamesPayload as GamesPayload;
}
export function getGame(): Game {
  return gamesPayload.game as Game;
}
export function getGames(): Game {
  return getGame();
}
export function getGroupPayload(): GroupPayload {
  return groupPayload as GroupPayload;
}
export function getGroup(): Group {
  return groupPayload.group as Group;
}
export function getVotes(): { upVotes: number; downVotes: number } {
  return gamesPayload.votes;
}

// ── codes ────────────────────────────────────────────────────────────────
export type CodeStatus = "active" | "reported" | "expired";

export type CodeRow = {
  string: string;
  reward: string;
  status: string;
  publication_verdict: string;
  first_reported: string;
  checked_at: string;
  independent_confirmations: number;
  expired: boolean;
  reward_note: string | null;
};

export type CodesPayload = typeof codesPayload & { codes: CodeRow[] };

export function getCodesPayload(): CodesPayload {
  return codesPayload as CodesPayload;
}
export function getCodes(): CodeRow[] {
  return (codesPayload.codes as CodeRow[]) ?? [];
}

/** Official-listing rows read as active; everything else not expired is reported. */
export function codeDisplayStatus(
  code: Pick<CodeRow, "status" | "expired">,
): CodeStatus {
  const status = String(code.status).toLowerCase();
  if (code.expired || status === "expired") return "expired";
  if (status === "official") return "active";
  return "reported";
}

// ── badges ───────────────────────────────────────────────────────────────
export type BadgesPayload = typeof badgesPayload;

export function getBadgesPayload(): BadgesPayload {
  return badgesPayload as BadgesPayload;
}
export function getBadges(): never[] {
  return (badgesPayload.badges as never[]) ?? [];
}

// ── game passes ──────────────────────────────────────────────────────────
export type GamePass = (typeof passesPayload.passes)[number] & {
  price_robux: number | null;
  isForSale: boolean;
};
export type PassesPayload = typeof passesPayload & { passes: GamePass[] };

export function getPassesPayload(): PassesPayload {
  return passesPayload as PassesPayload;
}
export function getPasses(): GamePass[] {
  return (passesPayload.passes as GamePass[]) ?? [];
}

/** Passes on sale, cheapest first; ties keep their API order. */
export function getPassesForSale(): GamePass[] {
  return getPasses()
    .filter((p) => p.isForSale && p.price_robux !== null)
    .sort((a, b) => (a.price_robux ?? 0) - (b.price_robux ?? 0));
}

export function getPassesNotForSale(): GamePass[] {
  return getPasses().filter((p) => !p.isForSale);
}

export function getForSaleTotal(): number {
  return getPassesForSale().reduce((sum, p) => sum + (p.price_robux ?? 0), 0);
}

// ── community facts ──────────────────────────────────────────────────────
export type CommunityFacts = typeof communityFacts;
export type VideoRow = CommunityFacts["youtube_videos"][number];
export type PlayerReport = CommunityFacts["player_reports"][number];
export type LocationRow = CommunityFacts["locations"][number];
export type NamedPart = CommunityFacts["named_parts"][number];

export function getCommunityFacts(): CommunityFacts {
  return communityFacts as CommunityFacts;
}
export function getYouTubeVideos(): VideoRow[] {
  return (communityFacts.youtube_videos as VideoRow[]) ?? [];
}
export function getPlayerReports(): PlayerReport[] {
  return (communityFacts.player_reports as PlayerReport[]) ?? [];
}
export function getLocations(): LocationRow[] {
  return (communityFacts.locations as LocationRow[]) ?? [];
}
export function getNamedParts(): NamedPart[] {
  return (communityFacts.named_parts as NamedPart[]) ?? [];
}

// ── media manifest ───────────────────────────────────────────────────────
export type MediaManifest = typeof mediaManifest;
export function getMediaManifest(): MediaManifest {
  return mediaManifest as MediaManifest;
}

// ── formatters ───────────────────────────────────────────────────────────

export function formatCount(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

/** Calendar date in the payload's CST zone (UTC+8). */
export function formatCstDate(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")}`;
}

/**
 * Official record timestamps are stored in UTC; record tables print the UTC
 * calendar date so a late-evening UTC timestamp does not read as the next day.
 */
export function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")}`;
}

/** Month + year in the payload's CST zone. */
export function formatMonthYear(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    month: "long",
    year: "numeric",
  }).format(d);
}

/** Keep the source record's UTC clock time (for timestamps the API returns). */
export function formatStamp(iso: string): string {
  const d = new Date(iso);
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

/** Short date like "26 Nov 2026" (UTC calendar, for report dates stored as YYYY-MM-DD). */
export function formatDayShort(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  const months = [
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
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
