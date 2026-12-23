export type MediaKey = "homeHero" | "gameIcon";

export type LinkItem = { label: string; href: string };
export type Cta = { label: string; href: string };

export type Part =
  | { t: "p"; text: string; spacing?: string; muted?: boolean }
  | { t: "features"; items: string[]; spacing?: string }
  | { t: "steps"; items: string[]; spacing?: string }
  | { t: "links"; items: { label: string; href: string; body: string }[]; spacing?: string }
  | { t: "stats"; items: { label: string; value: string }[]; spacing?: string }
  | {
      t: "data";
      kind:
        | "codes"
        | "redemptionSteps"
        | "failureCases"
        | "passes"
        | "records"
        | "timeline"
        | "passBundles"
        | "communityVideos"
        | "playerReports"
        | "locations"
        | "namedParts"
        | "identity";
      headers?: string[];
      spacing?: string;
      caption?: string;
      include?: string[];
      rowLabels?: string[];
    }
  | {
      t: "matrix";
      headers: string[];
      rows: string[][];
      spacing?: string;
      caption?: string;
    }
  | { t: "checked"; text: string; links?: LinkItem[] }
  | { t: "chip"; media: MediaKey; caption: string }
  | { t: "figure"; media: MediaKey; caption: string }
  | {
      t: "cards";
      items: { href: string; kicker: string; title: string; body: string }[];
    };

export type HeroBlock = {
  t: "hero";
  kicker?: string;
  lead: string;
  ctas?: Cta[];
  stats?: { label: string; value: string }[];
  aside?: Part[];
};
export type SectionBlock = { t: "section"; id: string; title: string; body: Part[] };
export type NoticeBlock = { t: "notice"; title: string; body: Part[] };
export type FaqBlockType = { t: "faq"; id: string; title: string; items: { q: string; a: string }[] };
export type AfterNextBlock = { t: "afterNext"; items: { href: string; label: string; body: string }[] };
export type ToolBlock = {
  t: "tool";
  id: string;
  kind: "passPlanner";
  title: string;
  intro: string;
  labels: Record<string, string>;
};
export type Block =
  | HeroBlock
  | SectionBlock
  | NoticeBlock
  | FaqBlockType
  | AfterNextBlock
  | ToolBlock;

export type Checked = Extract<Part, { t: "checked" }>;

export type PageDict = {
  meta: { title: string; description: string };
  h1: string;
  blocks: Block[];
};

export type FooterDict = {
  guidesAria: string;
  guidesHeading: string;
  officialAria: string;
  officialHeading: string;
  siteAria: string;
  siteHeading: string;
  labels: Record<string, string>;
};

export type Dictionary = {
  common: {
    siteName: string;
    skipToContent: string;
    navLabel: string;
    more: string;
    menu: string;
    language: string;
    footerDisclaimer: string;
    footerSources: string;
    footerContact: string;
    footerPrivacy: string;
    footerAbout: string;
    lastUpdated: string;
    primaryNavLabel?: string;
    languageSwitcherAria?: string;
    siteShort?: string;
    defaultTitle?: string;
    defaultDescription?: string;
    footerBlurb?: string;
    footerCopyright?: string;
    nextSteps?: string;
    footer?: FooterDict;
    notFound?: { title: string; h1: string; body: string; home: string };
    [key: string]: unknown;
  };
  nav: Record<string, string>;
  data: {
    labels: {
      active: string;
      reported: string;
      expired: string;
      copy: string;
      copied: string;
      forSale: string;
      notForSale: string;
      notPublished: string;
      noValue: string;
      recordCreated: string;
      recordUpdated?: string;
      mediaCredit: string;
      status: Record<string, string>;
      [key: string]: string | Record<string, string> | undefined;
    };
    media: Record<MediaKey, { alt: string; caption?: string }>;
  };
  pages: Record<string, PageDict>;
};
