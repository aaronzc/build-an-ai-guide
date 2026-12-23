export type RouteKind = "home" | "task" | "support" | "purchase" | "policy";

export type RouteDef = {
  path: string;
  kind: RouteKind;
  priority: number;
  navLabel: string;
  title: string;
  description: string;
  lastmod: string;
};

const LASTMOD = "2026-12-23";

// Titles/descriptions are fallbacks; page metadata comes from i18n dictionaries.
export const ROUTES: RouteDef[] = [
  {
    path: "/",
    kind: "home",
    priority: 1.0,
    navLabel: "Home",
    title: "Build an AI on Roblox: Codes, Passes, PC Parts and Data Center Guide",
    description:
      "A dated guide to Build an AI on Roblox: the garage-to-data-center loop, PC parts, AI training, game passes, codes and the December 2026 update record.",
    lastmod: LASTMOD,
  },
  {
    path: "/codes",
    kind: "task",
    priority: 0.95,
    navLabel: "Codes",
    title: "Build an AI Codes (December 2026): 7 Working Codes, Community-Reported",
    description:
      "Seven Build an AI codes reported by multiple dated community tables, checked 23 December 2026, with rewards, redemption steps and failure cases.",
    lastmod: LASTMOD,
  },
  {
    path: "/how-to-play",
    kind: "support",
    priority: 0.9,
    navLabel: "How to Play",
    title: "How to Play Build an AI on Roblox: Loop, Rules and First Session",
    description:
      "The Build an AI loop from parts delivery to AI generations, tests and data center expansion, with the rules that limit a first session.",
    lastmod: LASTMOD,
  },
  {
    path: "/game-passes",
    kind: "purchase",
    priority: 0.85,
    navLabel: "Game Passes",
    title: "Build an AI Game Passes: All 8 Prices, What They Do and What to Buy First",
    description:
      "All 8 Build an AI game passes with official prices, exact descriptions, the 7 on sale, the off-sale Borealis PC and a pass budget planner.",
    lastmod: LASTMOD,
  },
  {
    path: "/pc-parts",
    kind: "task",
    priority: 0.8,
    navLabel: "PC Parts",
    title: "Build an AI PC Parts: Cards, Chips, Fans, Power and Named Hardware",
    description:
      "The parts Build an AI names, from cards, chips, fans and power to the Varro Halo 160, Stanza Aurora and Hearth 1600, with build order and cable checks.",
    lastmod: LASTMOD,
  },
  {
    path: "/ai-training",
    kind: "task",
    priority: 0.75,
    navLabel: "AI Training",
    title: "Build an AI Training: Generations, Tests, S Grade and Top Models",
    description:
      "How AI training works in Build an AI, what the test grade and Top models board mean, and which passes change training speed or cash.",
    lastmod: LASTMOD,
  },
  {
    path: "/data-center",
    kind: "task",
    priority: 0.7,
    navLabel: "Data Center",
    title: "Build an AI Data Center: Garage to Loft, Warehouse and Desert Land",
    description:
      "The Build an AI expansion path from the garage to the city loft, brick warehouse and desert data center, with official text and dated community walkthroughs.",
    lastmod: LASTMOD,
  },
  {
    path: "/updates",
    kind: "task",
    priority: 0.65,
    navLabel: "Updates",
    title: "Build an AI Update Timeline: Record Stamps and December Changes",
    description:
      "The Build an AI record timeline from the 14 November 2026 creation to the 23 December 2026 update, with pass batches and dated community coverage.",
    lastmod: LASTMOD,
  },
  {
    path: "/about",
    kind: "policy",
    priority: 0.3,
    navLabel: "About",
    title: "About This Build an AI Guide",
    description:
      "What this fan-made Build an AI guide covers, where its facts come from, how corrections are handled and who runs the site.",
    lastmod: LASTMOD,
  },
  {
    path: "/privacy",
    kind: "policy",
    priority: 0.3,
    navLabel: "Privacy",
    title: "Privacy Policy",
    description:
      "What this Build an AI guide stores in your browser, which third-party script it loads and how outbound links work.",
    lastmod: LASTMOD,
  },
  {
    path: "/contact",
    kind: "policy",
    priority: 0.3,
    navLabel: "Contact",
    title: "Contact and Corrections",
    description:
      "How corrections are handled for this Build an AI guide, and where Roblox players go for game, account or purchase help.",
    lastmod: LASTMOD,
  },
];

/** Home first, then every evidenced wedge contiguously, in priority order. */
export const PRIMARY_NAV = [
  "/",
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
] as const;

/** Every non-home route in Primary is an evidenced wedge. */
export const WEDGE_HREFS = [
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
] as const;

/** No overflow links: the primary row is eight entries. */
export const MORE_NAV = [] as const;

export const FOOTER_NAV = ["/about", "/privacy", "/contact"] as const;

export const OVERVIEW_PATH = "/how-to-play";
export const TASK_PATHS = [
  "/codes",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
] as const;

export const SITEMAP_PATHS = ROUTES.map((r) => r.path);

export function getRoute(path: string): RouteDef | undefined {
  return ROUTES.find((r) => r.path === path);
}

export function getRoutesByKind(kind: RouteKind): RouteDef[] {
  return ROUTES.filter((r) => r.kind === kind);
}
