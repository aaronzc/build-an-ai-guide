export const SITE_NAME = "Build an AI Guide";

/** Canonical origin — pages.dev fallback until buildanai.top is bound. */
export const SITE_FALLBACK_ORIGIN = "https://build-an-ai-guide.pages.dev";

export const ADSENSE_PUBLISHER_ID = "ca-pub-1751212163990879";

export const PRIMARY_GAME = {
  name: "Build an AI",
  placeId: 125668991074299,
  universeId: 10776505075,
  rootPlaceId: 125668991074299,
  groupId: 462910444,
  creator: "dog go brrrrr",
  created: "2026-11-14",
  officialPlayUrl:
    "https://www.roblox.com/games/125668991074299/Build-an-AI",
  officialGroupUrl: "https://www.roblox.com/groups/462910444",
} as const;

/**
 * Bumped when any mark-derived icon asset changes (favicon/app-icon/mark PNGs).
 * The ICO is a derived container; stamp the version from the mark bytes.
 * Stamped as v- + sha256(mark.svg)[:8].
 */
export const ICON_VERSION = "v-7b7d9994";

export const SITEMAP_LAST_MODIFIED: Record<string, string> = {
  "/": "2026-12-23",
  "/codes": "2026-12-23",
  "/how-to-play": "2026-12-23",
  "/game-passes": "2026-12-23",
  "/pc-parts": "2026-12-23",
  "/ai-training": "2026-12-23",
  "/data-center": "2026-12-23",
  "/updates": "2026-12-23",
  "/about": "2026-12-23",
  "/privacy": "2026-12-23",
  "/contact": "2026-12-23",
};

function cleanOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim().replace(/\/$/, "") || "";
  if (!trimmed) return null;
  if (/^(https?:\/\/)?(localhost|127\.0\.0\.1)(:|\/|$)/i.test(trimmed)) return null;
  if (/\.local(\/|$|:)/i.test(trimmed)) return null;
  return trimmed;
}

export function getSiteUrl(): string {
  return cleanOrigin(process.env.NEXT_PUBLIC_SITE_URL) || SITE_FALLBACK_ORIGIN;
}

export function absoluteUrl(path: string): string {
  const root = getSiteUrl().replace(/\/$/, "");
  if (!path || path === "/") return `${root}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${root}${normalized}`;
}
