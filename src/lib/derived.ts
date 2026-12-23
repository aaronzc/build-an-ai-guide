import {
  formatCount,
  formatUtcDate,
  getCommunityFacts,
  getGame,
  getGroupPayload,
  getPasses,
} from "@/lib/data";
import { PRIMARY_GAME } from "@/lib/site";

/**
 * Derived rows built only from frozen official payloads and the dated
 * community ledger. Every cell is a payload string, a payload number, or
 * arithmetic over payload prices. No authored figures.
 */
export type DerivedRow = { name: string; cells: string[] };

/** Two-pass bundles priced from the official pass list, cheapest first. */
export function passBundleRows(): DerivedRow[] {
  const price = (name: string) =>
    getPasses().find((p) => p.name === name)?.price_robux ?? 0;
  const combos: { name: string; parts: string[] }[] = [
    { name: "2x Cash + 2x Compute", parts: ["2x Cash", "2x Compute"] },
    { name: "2x Cash + VIP", parts: ["2x Cash", "VIP"] },
    {
      name: "2x Cash + 2x Compute + Express Delivery",
      parts: ["2x Cash", "2x Compute", "Express Delivery"],
    },
    {
      name: "OP Pack alone",
      parts: ["OP Pack"],
    },
    {
      name: "2x Cash + 2x Compute + VIP",
      parts: ["2x Cash", "2x Compute", "VIP"],
    },
  ];
  return combos.map((combo) => {
    const total = combo.parts.reduce((sum, part) => sum + price(part), 0);
    return {
      name: combo.name,
      cells: [combo.parts.join(" + "), `${formatCount(total)} R$`],
    };
  });
}

/** Every dated stamp the official records carry, newest first. */
export function timelineRows(): DerivedRow[] {
  const game = getGame();
  const group = getGroupPayload();
  const rows: { date: string; label: string; what: string; source: string }[] = [];

  rows.push({
    date: game.created,
    label: "Game record created",
    what: `Build an AI appears in the Roblox games API for universe ${game.id}.`,
    source: "Game record",
  });
  rows.push({
    date: game.updated,
    label: "Game record last updated",
    what: "The latest modification stamp on the public game record at this check.",
    source: "Game record",
  });
  rows.push({
    date: group.community_tier.tierUpdatedTime,
    label: "Group community tier updated",
    what: `The creator group is recorded at tier ${group.community_tier.currentTier} (previous tier ${group.community_tier.previousTier}).`,
    source: "Group record",
  });

  for (const pass of getPasses()) {
    rows.push({
      date: pass.created,
      label: `${pass.name} pass created`,
      what: `Pass record created; the public description reads "${pass.displayDescription}"`,
      source: "Game-pass record",
    });
    if (pass.updated !== pass.created) {
      rows.push({
        date: pass.updated,
        label: `${pass.name} pass record updated`,
        what: "The last update stamp on the pass record; the description above is the text carried at this check.",
        source: "Game-pass record",
      });
    }
  }

  const seen = new Set<string>();
  return rows
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .filter((row) => {
      const key = `${row.date}|${row.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((row) => ({
      name: formatUtcDate(row.date),
      cells: [row.label, row.what],
    }));
}

/** Dated community coverage: topic, channel, published date, views at check. */
export function communityVideoRows(): DerivedRow[] {
  return [...getCommunityFacts().youtube_videos]
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .map((video) => ({
      name: video.topic,
      cells: [
        video.title,
        video.channel,
        formatUtcDate(video.published_at),
        formatCount(video.views),
      ],
    }));
}

/** Game identity rows: the stable official identifiers a reader can verify. */
export function identityRows(): DerivedRow[] {
  return [
    { name: "Game", cells: [PRIMARY_GAME.name] },
    { name: "Creator group", cells: [PRIMARY_GAME.creator] },
    { name: "Place ID", cells: [String(PRIMARY_GAME.placeId)] },
    { name: "Universe ID", cells: [String(PRIMARY_GAME.universeId)] },
    { name: "Group ID", cells: [String(PRIMARY_GAME.groupId)] },
  ];
}
