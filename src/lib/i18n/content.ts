import {
  formatCount,
  formatCstDate,
  formatDayShort,
  formatMonthYear,
  formatStamp,
  getCodes,
  getCodesPayload,
  getCommunityFacts,
  getForSaleTotal,
  getGame,
  getGamesPayload,
  getGroup,
  getGroupPayload,
  getPasses,
  getPassesForSale,
  getPassesPayload,
  getPlayerReports,
  getVotes,
  getYouTubeVideos,
  type GamePass,
} from "@/lib/data";
import type { Dictionary } from "@/lib/i18n/messages/types";
import { PRIMARY_GAME } from "@/lib/site";

/**
 * Facts live once in src/data/*.json. Dictionary copy fills {tokens} at render.
 * Every count below is derived from the payload arrays, never typed by hand.
 * Check dates are rendered in the payload's CST calendar; record stamps keep
 * their exact UTC clock time.
 */
export function buildVars(dict: Dictionary): Record<string, string | number> {
  const game = getGame();
  const group = getGroup();
  const facts = getCommunityFacts();
  const codesPayload = getCodesPayload();
  const codes = getCodes();
  const passes = getPasses();
  const forSale = getPassesForSale();
  const videos = getYouTubeVideos();
  const reports = getPlayerReports();
  const votes = getVotes();

  const active = codes.filter((c) => String(c.status).toLowerCase() === "official");
  const reported = codes.filter((c) => String(c.status).toLowerCase() !== "official");

  const passByName = (name: string): GamePass | undefined =>
    passes.find((p) => p.name === name);
  const priceOf = (name: string) => passByName(name)?.price_robux ?? 0;

  const recentVideos = [...videos].sort(
    (a, b) => Date.parse(b.published_at) - Date.parse(a.published_at),
  );

  return {
    siteName: dict.common.siteName,
    gameName: PRIMARY_GAME.name,
    creator: PRIMARY_GAME.creator,
    placeId: PRIMARY_GAME.placeId,
    universeId: PRIMARY_GAME.universeId,
    playUrl: PRIMARY_GAME.officialPlayUrl,
    groupUrl: PRIMARY_GAME.officialGroupUrl,
    groupName: group.name,
    groupId: group.id,
    groupMembers: formatCount(group.memberCount),
    groupOwner: group.ownerDisplayName,
    tierCurrent: getGroupPayload().community_tier.currentTier,
    tierPrevious: getGroupPayload().community_tier.previousTier,
    genre: game.genre_l1,
    maxPlayers: game.maxPlayers,
    playing: formatCount(game.playing),
    visits: formatCount(game.visits),
    favourites: formatCount(game.favoritedCount),
    upVotes: formatCount(votes.upVotes),
    downVotes: formatCount(votes.downVotes),
    gameCreated: formatCstDate(game.created),
    gameUpdated: formatCstDate(game.updated),
    gameCreatedStamp: formatStamp(game.created),
    gameUpdatedStamp: formatStamp(game.updated),
    checkedDate: formatCstDate(getGamesPayload().checked_at),
    checkedMonth: formatMonthYear(getGamesPayload().checked_at),
    codesDate: formatCstDate(codesPayload.checked_at),
    passesDate: formatCstDate(getPassesPayload().checked_at),
    factsDate: formatCstDate(facts.checked_at),
    codeCount: codes.length,
    communityCodeCount: reported.length,
    activeCodeCount: active.length,
    codeFirstReported: codes.length
      ? formatDayShort(
          codes
            .map((c) => c.first_reported)
            .sort()
            .slice(-1)[0],
        )
      : "",
    codeConfirmations: codes.length ? codes[0].independent_confirmations : 0,
    passCount: passes.length,
    passForSaleCount: forSale.length,
    passNotForSaleCount: passes.length - forSale.length,
    passTotal: formatCount(getForSaleTotal()),
    cheapestPassName: forSale[0]?.name ?? "",
    cheapestPassPrice: forSale[0]?.price_robux ?? 0,
    highestPassName: forSale[forSale.length - 1]?.name ?? "",
    highestPassPrice: forSale[forSale.length - 1]?.price_robux ?? 0,
    doubleCashPrice: priceOf("2x Cash"),
    doubleComputePrice: priceOf("2x Compute"),
    vipPrice: priceOf("VIP"),
    opPackPrice: priceOf("OP Pack"),
    expressPrice: priceOf("Express Delivery"),
    starterPrice: priceOf("Starter Pack"),
    contractPrice: priceOf("Third Contract Slot"),
    cashAndCompute: priceOf("2x Cash") + priceOf("2x Compute"),
    cashAndVip: priceOf("2x Cash") + priceOf("VIP"),
    cashComputeExpress:
      priceOf("2x Cash") + priceOf("2x Compute") + priceOf("Express Delivery"),
    videosCount: videos.length,
    reportsCount: reports.length,
    latestVideoTitle: recentVideos[0]?.title ?? "",
    latestVideoChannel: recentVideos[0]?.channel ?? "",
    latestVideoDate: recentVideos[0]
      ? formatCstDate(recentVideos[0].published_at)
      : "",
    badgeCount: 0,
    year: new Date().getUTCFullYear(),
  };
}
