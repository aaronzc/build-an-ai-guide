import { Children, Fragment, cloneElement, isValidElement, type ReactNode } from "react";
import Link from "next/link";
import { AfterNext } from "@/components/AfterNext";
import { CopyButton } from "@/components/CopyButton";
import { ExternalLink } from "@/components/ExternalLink";
import { FaqBlock } from "@/components/FaqBlock";
import { GuideFigure } from "@/components/GuideFigure";
import { JsonLd } from "@/components/JsonLd";
import { PageShell } from "@/components/PageShell";
import { PassPlanner } from "@/components/PassPlanner";
import { Section } from "@/components/Section";
import { TitleBand } from "@/components/TitleBand";
import {
  codeDisplayStatus,
  formatCount,
  formatCstDate,
  formatUtcDate,
  formatDayShort,
  getBadgesPayload,
  getCodes,
  getCodesPayload,
  getCommunityFacts,
  getGame,
  getGamesPayload,
  getGroup,
  getLocations,
  getNamedParts,
  getPasses,
  getPassesNotForSale,
  getPassesPayload,
  getPassesForSale,
  getPlayerReports,
  getVotes,
} from "@/lib/data";
import type { Locale } from "@/lib/i18n/config";
import { buildVars } from "@/lib/i18n/content";
import {
  communityVideoRows,
  identityRows,
  passBundleRows,
  timelineRows,
} from "@/lib/derived";
import { fillVars, getMessages } from "@/lib/i18n/messages";
import type {
  Block,
  Checked,
  Dictionary,
  MediaKey,
  Part,
} from "@/lib/i18n/messages/types";
import { localePath } from "@/lib/i18n/paths";
import { Rich } from "@/lib/i18n/rich";
import {
  faqPageJsonLd,
  GAME_ICON_MEDIA,
  itemListJsonLd,
  videoGameJsonLd,
  VISIBLE_PAGE_MEDIA,
} from "@/lib/seo";
import { PRIMARY_GAME } from "@/lib/site";

type Ctx = {
  locale: Locale;
  vars: Record<string, string | number>;
  times: Record<string, string>;
  dict: Dictionary;
  currentPath: string;
};

const TIME_TOKEN = /\{(gamesDate|codesDate|passesDate|factsDate)\}/g;

const VIDEO_GAME_PAGES = new Set(["/", "/how-to-play"]);

const MEDIA_SRC: Record<MediaKey, { path: string; width: number; height: number }> = {
  homeHero: VISIBLE_PAGE_MEDIA["/"]!,
  gameIcon: GAME_ICON_MEDIA,
};

const isExternal = (href: string) => /^https?:\/\//i.test(href);

function cx(...names: Array<string | false | undefined>): string | undefined {
  return names.filter(Boolean).join(" ") || undefined;
}

function R({ text, ctx }: { text: string; ctx: Ctx }): ReactNode {
  TIME_TOKEN.lastIndex = 0;
  if (!TIME_TOKEN.test(text)) {
    return <Rich text={text} locale={ctx.locale} vars={ctx.vars} />;
  }
  TIME_TOKEN.lastIndex = 0;
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = TIME_TOKEN.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(
        <Rich
          key={`t-${match.index}`}
          text={text.slice(last, match.index)}
          locale={ctx.locale}
          vars={ctx.vars}
        />,
      );
    }
    const iso = ctx.times[match[1]];
    nodes.push(
      <time key={`time-${match.index}`} dateTime={iso}>
        {formatCstDate(iso)}
      </time>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    nodes.push(
      <Rich key="tail" text={text.slice(last)} locale={ctx.locale} vars={ctx.vars} />,
    );
  }
  return <>{nodes}</>;
}

function MediaFigure({
  media,
  caption,
  ctx,
  className,
  sizes,
  priority,
}: {
  media: MediaKey;
  caption: string;
  ctx: Ctx;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const asset = MEDIA_SRC[media];
  return (
    <GuideFigure
      className={className ?? ""}
      src={asset.path}
      alt={ctx.dict.data.media[media].alt}
      width={asset.width}
      height={asset.height}
      caption={fillVars(caption, ctx.vars)}
      officialHref={PRIMARY_GAME.officialPlayUrl}
      creditLabel={ctx.dict.data.labels.mediaCredit}
      sizes={sizes}
      priority={priority}
    />
  );
}

function CheckedLine({ part, ctx }: { part: Checked; ctx: Ctx }) {
  const links = part.links ?? [];
  return (
    <p className="scoped-check mt-3">
      <R text={part.text} ctx={ctx} />
      {links.length ? (
        <>
          {" · "}
          {links.map((link, index) => {
            const href = fillVars(link.href, ctx.vars);
            const label = fillVars(link.label, ctx.vars);
            return (
              <Fragment key={`${href}-${index}`}>
                {index > 0 ? " · " : ""}
                {isExternal(href) ? (
                  <ExternalLink
                    href={href}
                    className="underline underline-offset-2 hover:text-foam"
                  >
                    {label}
                  </ExternalLink>
                ) : (
                  <Link href={localePath(ctx.locale, href)} className="inline-link">
                    {label}
                  </Link>
                )}
              </Fragment>
            );
          })}
        </>
      ) : null}
    </p>
  );
}

function HeaderRow({ headers }: { headers: string[] }) {
  return (
    <thead>
      <tr>
        {headers.map((header, index) => (
          <th key={index} scope="col">
            {header}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function Table({
  caption,
  headers,
  spacing,
  id,
  children,
}: {
  caption?: string;
  headers: string[];
  spacing: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("table-scroll", spacing)}>
      <table className="data-table" id={id}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <HeaderRow headers={headers} />
        <tbody>
          {Children.map(children, (row) => {
            if (!isValidElement(row)) return row;
            const rowProps = row.props as { children?: ReactNode };
            const cells = Children.map(rowProps.children, (cell, index) => {
              if (!isValidElement(cell) || cell.type !== "td") return cell;
              return cloneElement(cell, { "data-label": headers[index] ?? "" } as never);
            });
            return cloneElement(row, {}, cells);
          })}
        </tbody>
      </table>
    </div>
  );
}

function Pill({ tone, label }: { tone: "active" | "reported"; label: string }) {
  return <span className={`status-pill status-pill--${tone}`}>{label}</span>;
}

function DataPart({
  part,
  ctx,
}: {
  part: Extract<Part, { t: "data" }>;
  ctx: Ctx;
}): ReactNode {
  const labels = ctx.dict.data.labels;
  const headers = part.headers ?? [];
  const spacing = part.spacing ?? "mt-4";
  const caption = part.caption ? fillVars(part.caption, ctx.vars) : undefined;

  switch (part.kind) {
    case "codes":
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {getCodes().map((row) => {
            const status = codeDisplayStatus(row);
            return (
              <tr key={row.string}>
                <th scope="row">
                  <code className="code-cell">{row.string}</code>{" "}
                  <CopyButton
                    value={row.string}
                    label={String(labels.copy)}
                    copiedLabel={String(labels.copied)}
                  />
                </th>
                <td>
                  {row.reward}
                  {row.reward_note ? (
                    <p className="mt-1 text-sm text-ink-muted">{row.reward_note}</p>
                  ) : null}
                </td>
                <td>
                  <Pill
                    tone={status === "active" ? "active" : "reported"}
                    label={labels[status] ?? status}
                  />
                  <p className="mt-1 text-sm text-ink-muted">
                    {String(labels.confirmations).replace(
                      "{count}",
                      String(row.independent_confirmations),
                    )}
                  </p>
                </td>
                <td>{formatDayShort(row.first_reported)}</td>
                <td>{formatCstDate(row.checked_at)}</td>
              </tr>
            );
          })}
        </Table>
      );

    case "redemptionSteps":
      return (
        <ol className={cx("step-list", spacing)}>
          {getCodesPayload().redemption.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      );

    case "failureCases":
      return (
        <ul className={cx("feature-list", spacing)}>
          {getCodesPayload().failure_cases.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      );

    case "passes": {
      const rows = [
        ...getPassesForSale(),
        ...getPassesNotForSale(),
      ].filter((pass) => !part.include || part.include.includes(pass.name));
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {rows.map((pass) => (
            <tr key={pass.id} data-pass-id={pass.id}>
              <th scope="row">{pass.name}</th>
              <td className="num">
                {pass.isForSale
                  ? `${formatCount(pass.price_robux ?? 0)} ${String(labels.currency)}`
                  : String(labels.notForSale)}
              </td>
              <td>
                {pass.isForSale && pass.displayDescription.startsWith("#") ? (
                  <span className="text-ink-muted">{String(labels.descriptionHidden)}</span>
                ) : (
                  pass.displayDescription
                )}
                <p className="mt-1 text-sm text-ink-muted">
                  {String(labels.recordCreated)}{" "}
                  <time dateTime={pass.created}>{formatUtcDate(pass.created)}</time>
                  {" · "}
                  {String(labels.recordUpdated)}{" "}
                  <time dateTime={pass.updated}>{formatUtcDate(pass.updated)}</time>
                </p>
              </td>
              <td>
                <Pill
                  tone={pass.isForSale ? "active" : "reported"}
                  label={pass.isForSale ? labels.forSale : String(labels.notForSale)}
                />
              </td>
            </tr>
          ))}
        </Table>
      );
    }

    case "records": {
      const game = getGame();
      const votes = getVotes();
      const rows: { label: string; value: string }[] = [
        { label: String(labels.recordPlaying), value: formatCount(game.playing) },
        { label: String(labels.recordVisits), value: formatCount(game.visits) },
        { label: String(labels.recordFavourites), value: formatCount(game.favoritedCount) },
        { label: String(labels.recordUpvotes), value: formatCount(votes.upVotes) },
        { label: String(labels.recordDownvotes), value: formatCount(votes.downVotes) },
        { label: String(labels.recordMaxPlayers), value: String(game.maxPlayers) },
        { label: String(labels.recordBadges), value: String(getBadgesPayload().badges.length) },
        {
          label: String(labels.recordCreated),
          value: formatUtcDate(game.created),
        },
        {
          label: String(labels.recordUpdated),
          value: formatUtcDate(game.updated),
        },
      ];
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td className="num">{row.value}</td>
            </tr>
          ))}
        </Table>
      );
    }

    case "passBundles":
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {passBundleRows().map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              {row.cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </Table>
      );

    case "timeline":
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {timelineRows().map((row, index) => (
            <tr key={`${row.name}-${index}`}>
              <th scope="row" className="num">{row.name}</th>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </Table>
      );

    case "communityVideos": {
      const rows = communityVideoRows().filter(
        (row) => !part.include || part.include.includes(row.name),
      );
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {rows.map((row, index) => (
            <tr key={index}>
              <th scope="row">{row.name}</th>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </Table>
      );
    }

    case "playerReports": {
      const reports = getPlayerReports().filter(
        (report) => !part.include || part.include.includes(report.topic),
      );
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {reports.map((report) => (
            <tr key={report.topic}>
              <th scope="row">{report.topic}</th>
              <td>{report.claim}</td>
              <td>{report.evidence}</td>
              <td>
                <Pill tone="reported" label={String(labels.status.community)} />
              </td>
            </tr>
          ))}
        </Table>
      );
    }

    case "locations":
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {getLocations().map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              <td>{row.official_text}</td>
              <td>{row.community_note}</td>
            </tr>
          ))}
        </Table>
      );

    case "namedParts":
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {getNamedParts().map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              <td>{row.kind}</td>
              <td>{row.named_in}</td>
              <td>{row.text}</td>
            </tr>
          ))}
        </Table>
      );

    case "identity":
      return (
        <Table caption={caption} headers={headers} spacing={spacing}>
          {identityRows().map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              {row.cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </Table>
      );

    default:
      return null;
  }
}

function renderPart(part: Part, ctx: Ctx): ReactNode {
  switch (part.t) {
    case "p":
      return (
        <p className={cx(part.spacing, part.muted && "text-ink-muted")}>
          <R text={part.text} ctx={ctx} />
        </p>
      );

    case "features":
      return (
        <ul className={cx("feature-list", part.spacing)}>
          {part.items.map((item, index) => (
            <li key={index}>
              <R text={item} ctx={ctx} />
            </li>
          ))}
        </ul>
      );

    case "steps":
      return (
        <ol className={cx("step-list", part.spacing ?? "mt-4")}>
          {part.items.map((item, index) => (
            <li key={index}>
              <R text={item} ctx={ctx} />
            </li>
          ))}
        </ol>
      );

    case "links":
      return (
        <ul className={cx(part.spacing, "grid gap-3 sm:grid-cols-2")}>
          {part.items.map((item) => {
            const external = isExternal(item.href);
            return (
              <li key={item.href}>
                {external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-link font-semibold"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={localePath(ctx.locale, item.href)}
                    className="inline-link font-semibold"
                  >
                    {item.label}
                  </Link>
                )}
                {" — "}
                <R text={item.body} ctx={ctx} />
              </li>
            );
          })}
        </ul>
      );

    case "stats":
      return (
        <dl className={cx("stat-strip", part.spacing)}>
          {part.items.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{fillVars(item.value, ctx.vars)}</dd>
            </div>
          ))}
        </dl>
      );

    case "matrix":
      return (
        <Table
          caption={part.caption ? fillVars(part.caption, ctx.vars) : undefined}
          headers={part.headers}
          spacing={part.spacing ?? "mt-4"}
        >
          {part.rows.map((row, index) => (
            <tr key={index}>
              <th scope="row">
                <R text={row[0]} ctx={ctx} />
              </th>
              {row.slice(1).map((cell, cellIndex) => (
                <td key={cellIndex}>
                  <R text={cell} ctx={ctx} />
                </td>
              ))}
            </tr>
          ))}
        </Table>
      );

    case "data":
      return <DataPart part={part} ctx={ctx} />;

    case "checked":
      return <CheckedLine part={part} ctx={ctx} />;

    case "chip":
      return (
        <MediaFigure
          media={part.media}
          caption={part.caption}
          ctx={ctx}
          className="guide-figure--compact mt-4"
          sizes="96px"
        />
      );

    case "figure":
      return (
        <MediaFigure
          media={part.media}
          caption={part.caption}
          ctx={ctx}
          className="mt-4"
          sizes="(max-width: 768px) 100vw, 768px"
          priority={ctx.currentPath === "/"}
        />
      );

    case "cards":
      return (
        <ul className="card-grid mt-4">
          {part.items.map((item) => (
            <li key={item.href}>
              <Link href={localePath(ctx.locale, item.href)} className="card">
                <span className="card-kicker">{fillVars(item.kicker, ctx.vars)}</span>
                <span className="card-title">{fillVars(item.title, ctx.vars)}</span>
                <span className="card-body">
                  <R text={item.body} ctx={ctx} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      );

    default:
      return null;
  }
}

function renderParts(parts: Part[], ctx: Ctx): ReactNode {
  return parts.map((part, index) => <Fragment key={index}>{renderPart(part, ctx)}</Fragment>);
}

function renderBlock(block: Block, ctx: Ctx, h1: string): ReactNode {
  switch (block.t) {
    case "hero":
      return (
        <header className="home-hero section-pad fade-up">
          <div className="home-hero__copy">
            {block.kicker ? (
              <p className="title-kicker">
                <R text={block.kicker} ctx={ctx} />
              </p>
            ) : null}
            <h1 className="title-hero mt-4">
              <R text={h1} ctx={ctx} />
            </h1>
            <p className="lead mt-6 max-w-2xl">
              <R text={block.lead} ctx={ctx} />
            </p>
            {block.ctas?.length ? (
              <div className="home-hero__actions mt-6">
                {block.ctas.map((cta, index) => (
                  <Link
                    key={cta.href}
                    href={localePath(ctx.locale, cta.href)}
                    className={index === 0 ? "btn-primary" : "btn-secondary"}
                  >
                    {cta.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
          {block.aside?.length ? (
            <div className="home-hero__aside">{renderParts(block.aside, ctx)}</div>
          ) : null}
          {block.stats?.length ? (
            <div className="home-hero__stats">
              <dl className="stat-strip">
                {block.stats.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{fillVars(item.value, ctx.vars)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </header>
      );

    case "section":
      return (
        <Section id={block.id} title={block.title}>
          {renderParts(block.body, ctx)}
        </Section>
      );

    case "notice":
      return (
        <section className="section-pad fade-up">
          <h2 className="text-2xl font-bold">{block.title}</h2>
          {renderParts(block.body, ctx)}
        </section>
      );

    case "faq":
      return (
        <FaqBlock
          heading={block.title}
          items={block.items.map((item) => ({
            question: fillVars(item.q, ctx.vars),
            answer: fillVars(item.a, ctx.vars),
          }))}
        />
      );

    case "afterNext":
      return (
        <AfterNext
          heading={ctx.dict.common.nextSteps ?? "Next steps"}
          links={block.items.map((item) => ({
            href: localePath(ctx.locale, item.href),
            label: item.label,
          }))}
        />
      );

    case "tool":
      return (
        <Section id={block.id} title={block.title}>
          <p>
            <R text={block.intro} ctx={ctx} />
          </p>
          <div className="mt-4">
            <PassPlanner labels={block.labels} />
          </div>
        </Section>
      );

    default:
      return null;
  }
}

function pageJsonLd(
  basePath: string,
  dict: Dictionary,
  vars: Record<string, string | number>,
): object[] {
  const page = dict.pages[basePath];
  if (!page) return [];
  const out: object[] = [];
  if (VIDEO_GAME_PAGES.has(basePath)) out.push(videoGameJsonLd());
  if (basePath === "/codes") {
    out.push(
      itemListJsonLd(
        fillVars(page.meta.title, vars),
        getCodes().map((c, index) => ({ name: c.string, position: index + 1 })),
      ),
    );
  }
  if (basePath === "/game-passes") {
    out.push(
      itemListJsonLd(
        fillVars(page.meta.title, vars),
        getPasses().map((p, index) => ({ name: p.name, position: index + 1 })),
      ),
    );
  }
  if (basePath === "/data-center") {
    out.push(
      itemListJsonLd(
        fillVars(page.meta.title, vars),
        getLocations().map((l, index) => ({ name: l.name, position: index + 1 })),
      ),
    );
  }
  if (basePath === "/pc-parts") {
    out.push(
      itemListJsonLd(
        fillVars(page.meta.title, vars),
        getNamedParts().map((p, index) => ({ name: p.name, position: index + 1 })),
      ),
    );
  }
  const faq = page.blocks.find((b): b is Extract<Block, { t: "faq" }> => b.t === "faq");
  if (faq) {
    out.push(
      faqPageJsonLd(
        faq.items.map((item) => ({
          question: fillVars(item.q, vars),
          answer: fillVars(item.a, vars),
        })),
      ),
    );
  }
  return out;
}

export function PageView({
  locale,
  basePath,
}: {
  locale: Locale;
  basePath: string;
}) {
  const dict = getMessages(locale);
  const page = dict.pages[basePath];
  if (!page) throw new Error(`Missing page copy for ${locale} ${basePath}`);

  const vars = buildVars(dict);
  const times = {
    gamesDate: getGamesPayload().checked_at,
    codesDate: getCodesPayload().checked_at,
    passesDate: getPassesPayload().checked_at,
    factsDate: getCommunityFacts().checked_at,
  };
  const ctx: Ctx = { locale, vars, times, dict, currentPath: basePath };

  const jsonLd = pageJsonLd(basePath, dict, vars);
  const isHome = basePath === "/";

  const metaTitle = fillVars(page.meta.title, vars);
  const metaDescription = fillVars(page.meta.description, vars);
  return (
    <PageShell
      locale={locale}
      basePath={basePath}
      title={metaTitle}
      description={metaDescription}
    >
      {jsonLd.map((node, index) => (
        <JsonLd key={index} data={node} />
      ))}
      {page.blocks.map((block, index) => {
        if (block.t === "hero") {
          if (!isHome) {
            return (
              <Fragment key={index}>
                <TitleBand
                  kicker={block.kicker ? fillVars(block.kicker, ctx.vars) : undefined}
                  h1={fillVars(page.h1, ctx.vars)}
                  lead={<R text={block.lead} ctx={ctx} />}
                />
                {block.aside?.length ? (
                  <div>{renderParts(block.aside, ctx)}</div>
                ) : null}
              </Fragment>
            );
          }
          return <Fragment key={index}>{renderBlock(block, ctx, page.h1)}</Fragment>;
        }
        return (
          <Fragment key={index}>{renderBlock(block, ctx, page.h1)}</Fragment>
        );
      })}
    </PageShell>
  );
}
