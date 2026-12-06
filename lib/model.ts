// Compass Radar's model: one sealed snapshot of the protocol universe in, one ranked board out.
//
// The board ranks every protocol that records no token yet: the snapshot's watchlist (the floor,
// never a ceiling) plus every other pre-token protocol the snapshot carries, because a radar that
// only repeats the floor finds nothing early. Protocols whose token already trades are never ranked;
// they are the evidence. Each category's live tokens trade at some multiple of the TVL they hold,
// and that multiple, read off the snapshot itself, is what a pre-token protocol in the category is
// valued with:
//
//   multiple   = median(mcap_usd / tvl_usd) over the category's live tokens (its family or the
//                whole market when the category is thin)
//                A category prices its own only with five or more live tokens behind it: below
//                five a median is one observation wide, or, at four, the average of the middle
//                two, and in this snapshot those thin medians sit in empty gaps (the four
//                cross-chain-bridge tokens trade at 0.20x, 0.24x, 2.20x and 3.62x, so the
//                four-token "median" of 1.22x is a multiple no live bridge actually trades
//                at). The family set, which pools alike categories, is the honest price there.
//   growth     = clamp(change_7d, -50, 100) per cent, unreported read as 0
//   growthMult = 1 + (growth / 100) x GROWTH_WEIGHT
//   maturity   = 0.70 + min(age_days, 1460) / 1460 x 0.30   (age unknown: a neutral 0.85)
//   implied    = max(1, round(tvl_usd x multiple x growthMult x maturity))
//
// No protocol name is ever special-cased: one function values every row, and each row carries the
// multiple it used, where that multiple came from and how many live tokens stand behind it, so a
// reader can check the arithmetic. The radar score, the reasons and the risk flags are the board's
// reading aids; the rank is the implied value's order and nothing else's.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard's method view states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_base: number;
  maturity_span: number;
  maturity_days: number;
  unknown_age_multiplier: number;
  min_category_comps: number;
  min_family_comps: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.6,
  growth_floor: -50,
  growth_cap: 100,
  maturity_base: 0.7,
  maturity_span: 0.3,
  maturity_days: 1460,
  unknown_age_multiplier: 0.85,
  min_category_comps: 5,
  min_family_comps: 4,
};

/** The model's version label: the dashboard names it and the board's rows carry it. */
export const MODEL_VERSION = 'compass-3';

/** How many live-token protocols the dashboard's evidence view carries, by market cap. */
export const LIVE_ROWS = 32;

/**
 * Category families: categories whose live tokens price alike, used only to widen a thin comp set.
 * A family is named by its work, never by a protocol, and a category in no family stands alone.
 */
export const FAMILIES: Record<string, string> = {
  Lending: 'Credit',
  CDP: 'Credit',
  'CDP Manager': 'Credit',
  'Uncollateralized Lending': 'Credit',
  'Collateral Markets': 'Credit',
  'Collateral Management': 'Credit',
  'Liquid Staking': 'Staking',
  'Liquid Restaking': 'Staking',
  Restaking: 'Staking',
  'Staking Pool': 'Staking',
  'Restaked BTC': 'Staking',
  'Anchor BTC': 'Staking',
  'Decentralized BTC': 'Staking',
  Bridge: 'Bridges',
  'Canonical Bridge': 'Bridges',
  'Cross Chain Bridge': 'Bridges',
  Yield: 'Yield',
  'Yield Aggregator': 'Yield',
  'Leveraged Farming': 'Yield',
  Farm: 'Yield',
  'Basis Trading': 'Yield',
  'Liquidity Manager': 'Yield',
  Derivatives: 'Derivatives',
  Options: 'Derivatives',
  'Options Vault': 'Derivatives',
  Synthetics: 'Derivatives',
  'Interest Rate Derivatives': 'Derivatives',
  RWA: 'Real-world and stable assets',
  'Dual-Token Stablecoin': 'Real-world and stable assets',
  'Algo-Stables': 'Real-world and stable assets',
  'Stablecoin Wrapper': 'Real-world and stable assets',
  'Stablecoin Issuer': 'Real-world and stable assets',
  'Reserve Currency': 'Real-world and stable assets',
  'Risk Curators': 'Capital allocation',
  'Onchain Capital Allocator': 'Capital allocation',
  Indexes: 'Capital allocation',
};

/** Where a row's multiple came from: its own category, its category's family, or the whole market. */
export type MultipleSource = 'category' | 'family' | 'market';

/** A farm step before it is flattened to the board's one-string form. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row, with the model's working shown. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  score: number;
  tier: string;
  reasons: string[];
  risks: string[];
  model: {
    multiple: number;
    multiple_source: MultipleSource;
    comp_count: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's view of one ranked row: everything the page shows, farm plan included. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  age_days: number | null;
  implied_value_usd: number;
  score: number;
  tier: string;
  watchlist: boolean;
  multiple: number;
  multiple_source: MultipleSource;
  comp_count: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  reasons: string[];
  risks: string[];
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the page shows the market's own value for it. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  multiple: number | null;
}

/** One category's evidence: how many wait, how many trade, and at what multiple the traders sit. */
export interface CategoryStat {
  category: string;
  family: string | null;
  pre_token: number;
  live: number;
  comps: number;
  median_multiple: number | null;
  median_change_7d: number | null;
}

/** Everything the dashboard renders, from the snapshot. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  universe_size: number;
  comp_count: number;
  market_multiple: number | null;
  rows: RadarRow[];
  live: LiveRow[];
  categories: CategoryStat[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Round to 4 decimal places, the board's stated precision for multipliers. */
export const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** The median of a non-empty list, or null for an empty one. */
function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** A whole day count from `listedAt` to `asOf`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Whether a protocol records no token at all: no market cap, no CoinGecko id, no symbol. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Categories that are by construction a product of another protocol or asset, never a launch of their own. */
const PRODUCT_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** A whole word wrapped, staked or staking in a name, in any case: the name itself says product, not protocol. */
const PRODUCT_WORD = /\b(wrapped|staked|staking)\b/i;

/** Names that begin with an exchange's name: the exchange's own product, not an independent launch. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;

/**
 * Whether a protocol is one the board may rank. The board applies the house's own watchlist screen
 * at every size, not only at the floor: pre-token, and not a wrapped, staked or bridged product of
 * a token that already trades (WBTC is Bitcoin on Ethereum, Binance staked ETH is ETH in a staking
 * product, and neither is waiting on a launch of its own), not an exchange, not a versioned pool.
 * The one part of the house's screen the snapshot cannot reproduce is the parent-protocol record,
 * which is not one of its ten fields.
 */
export function isRankable(p: SnapshotProtocol): boolean {
  return (
    isPreToken(p) &&
    !(p.category !== null && PRODUCT_CATEGORIES.has(p.category)) &&
    !PRODUCT_WORD.test(p.name) &&
    !EXCHANGE_PREFIX.test(p.name) &&
    !VERSIONED.test(p.name)
  );
}

/** A live token's value per dollar of TVL, or null when either figure is missing or no TVL is held. */
function liveMultiple(p: SnapshotProtocol): number | null {
  if (isPreToken(p) || p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) return null;
  return p.mcap_usd / p.tvl_usd;
}

/** The comp sets the multiples are read from: by category, by family, and the whole market. */
export interface CompBook {
  byCategory: Map<string, number[]>;
  byFamily: Map<string, number[]>;
  market: number[];
}

/** Read every live token's multiple in the snapshot into its category, its family and the market. */
export function compBook(snapshot: Snapshot): CompBook {
  const byCategory = new Map<string, number[]>();
  const byFamily = new Map<string, number[]>();
  const market: number[] = [];
  for (const p of snapshot.protocols) {
    const m = liveMultiple(p);
    if (m === null) continue;
    market.push(m);
    if (p.category !== null) {
      const list = byCategory.get(p.category) ?? [];
      list.push(m);
      byCategory.set(p.category, list);
      const family = FAMILIES[p.category];
      if (family !== undefined) {
        const fam = byFamily.get(family) ?? [];
        fam.push(m);
        byFamily.set(family, fam);
      }
    }
  }
  return { byCategory, byFamily, market };
}

/** The multiple one category is valued with, and the evidence behind it. */
export function multipleFor(
  category: string | null,
  book: CompBook,
  model: ModelConstants = MODEL,
): { multiple: number; source: MultipleSource; comps: number } {
  if (category !== null) {
    const own = book.byCategory.get(category) ?? [];
    const ownMedian = median(own);
    if (ownMedian !== null && own.length >= model.min_category_comps) {
      return { multiple: ownMedian, source: 'category', comps: own.length };
    }
    const family = FAMILIES[category];
    if (family !== undefined) {
      const kin = book.byFamily.get(family) ?? [];
      const kinMedian = median(kin);
      if (kinMedian !== null && kin.length >= model.min_family_comps) {
        return { multiple: kinMedian, source: 'family', comps: kin.length };
      }
    }
  }
  const marketMedian = median(book.market) ?? 1;
  return { multiple: marketMedian, source: 'market', comps: book.market.length };
}

/** The three multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  book: CompBook,
  model: ModelConstants = MODEL,
): {
  implied: number;
  multiple: number;
  source: MultipleSource;
  comps: number;
  growthPct: number;
  growthMult: number;
  maturityMult: number;
  age: number | null;
} {
  const age = ageDays(asOf, protocol.listed_at);
  const { multiple, source, comps } = multipleFor(protocol.category, book, model);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(protocol.change_7d, 0)));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const maturityMult =
    age === null
      ? model.unknown_age_multiplier
      : model.maturity_base + (Math.min(age, model.maturity_days) / model.maturity_days) * model.maturity_span;
  const implied = Math.max(1, Math.round(protocol.tvl_usd * multiple * growthMult * maturityMult));
  return { implied, multiple, source, comps, growthPct, growthMult, maturityMult, age };
}

/** The score band a row is shown in: a reading aid the method view defines, never the rank. */
export function tierFor(score: number): string {
  if (score >= 70) return 'Prime target';
  if (score >= 50) return 'Strong watch';
  if (score >= 32) return 'Watch';
  return 'Early signal';
}

const usdShort = (n: number): string => {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${n}`;
};

/** Why a row sits where it does, in the snapshot's own figures. */
function reasonsFor(
  p: SnapshotProtocol,
  v: ReturnType<typeof impliedValue>,
  onWatchlist: boolean,
  tvlBeatPct: number,
  categoryMedianChange: number | null,
): string[] {
  const reasons: string[] = [];
  const sourceText =
    v.source === 'category'
      ? `its category's ${v.comps} live tokens`
      : v.source === 'family'
        ? `${v.comps} live tokens across its category family`
        : `the market's ${v.comps} live tokens`;
  reasons.push(
    `Valued off ${sourceText}, which trade at a median ${round4(v.multiple)}x their TVL: ${usdShort(p.tvl_usd)} of TVL carries most of this row's implied value.`,
  );
  if (p.change_7d !== null && p.change_7d >= 5) {
    reasons.push(
      `TVL is up ${p.change_7d.toFixed(1)}% in seven days${categoryMedianChange !== null ? `, against a category median of ${categoryMedianChange.toFixed(1)}%` : ''}: capital is arriving before any token exists to chase.`,
    );
  } else if (p.change_7d !== null && p.change_7d > 0) {
    reasons.push(`TVL is growing, up ${p.change_7d.toFixed(1)}% in seven days, with no token recorded yet.`);
  }
  if (v.age !== null && v.age >= 730) {
    reasons.push(
      `Tracked for ${v.age.toLocaleString('en-US')} days with no token recorded: a long tokenless run at this size is the overhang a launch clears.`,
    );
  } else if (v.age !== null && v.age < 180) {
    reasons.push(`Only ${v.age} days on DefiLlama's record: early enough that a farmer's activity predates any points program.`);
  }
  if (p.chains.length >= 4) {
    reasons.push(`Live on ${p.chains.length} chains (${p.chains.slice(0, 3).join(', ')} and ${p.chains.length - 3} more): a launch would meet users on each of them.`);
  }
  if (onWatchlist) {
    reasons.push(`On the snapshot's watchlist: at least $50M of TVL and no token recorded, the house's own floor for a serious candidate.`);
  }
  if (tvlBeatPct >= 90) {
    reasons.push(`Its TVL is larger than ${Math.floor(tvlBeatPct)}% of the protocols on this board.`);
  }
  return reasons.slice(0, 4);
}

/** What should make a reader careful about a row, in the snapshot's own figures. */
function risksFor(p: SnapshotProtocol, v: ReturnType<typeof impliedValue>): string[] {
  const risks: string[] = [];
  if (p.change_7d !== null && p.change_7d >= 50) {
    risks.push(
      `TVL is up ${p.change_7d.toFixed(1)}% in seven days: growth that fast is often rented capital that leaves as quickly as it came, so the model caps the growth it credits at ${MODEL.growth_cap}% rather than extrapolate the spike.`,
    );
  }
  if (p.change_7d !== null && p.change_7d <= -10) {
    risks.push(`TVL fell ${Math.abs(p.change_7d).toFixed(1)}% in seven days: the implied value assumes the record holds, and this week it did not.`);
  }
  if (p.change_7d === null) {
    risks.push(`DefiLlama reports no seven-day change for it, so the model reads its growth as flat rather than guess.`);
  }
  if (p.chains.length === 1) {
    risks.push(`All of its TVL sits on one chain, ${p.chains[0]}: one chain's fortunes decide the position.`);
  }
  if (v.age === null) {
    risks.push(`No listing date on record, so the maturity term is the neutral ${MODEL.unknown_age_multiplier} instead of a measured age.`);
  }
  if (v.comps < MODEL.min_category_comps) {
    risks.push(`Its category has too few live tokens to price from, so the multiple leans on the wider market's ${v.comps} tokens.`);
  }
  if (p.category === null) {
    risks.push(`DefiLlama names no category for it, so no peer set prices it directly.`);
  }
  return risks.slice(0, 3);
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one core action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and leave the position open; a small borrow against it makes the usage read as real.`;
  if (c.includes('dex')) return `Trade through ${name} on ${chain} and provide $${capital} to its main pool; keep both the swaps and the liquidity in place.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name}, then use the bridged funds in one app on the far side.`;
  if (c.includes('stak') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token in the same wallet.`;
  if (c.includes('derivative') || c.includes('option') || c.includes('synthetic')) return `Deposit $${capital} of USDC as margin on ${name} and run one small hedged position to a natural close.`;
  if (c.includes('prediction')) return `Fund $${capital} and hold one position on ${name} through its settlement.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('index')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares untouched.`;
  if (c.includes('rwa') || c.includes('stable')) return `Mint or deposit $${capital} of the asset ${name} issues on ${chain} and hold it in the farming wallet.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy to expiry.`;
  if (c.includes('yield') || c.includes('farm') || c.includes('liquidity')) return `Provide $${capital} of liquidity through ${name} on ${chain} and keep the position open.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time, derived from the
 * protocol's own record (category, chains, TVL, age) and never from a hand-written list of names.
 * One wallet, real usage, a log: the habits that survive a sybil screen and a long wait alike.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  return [
    {
      text: `Open a fresh wallet for ${p.name} alone and fund it from your main wallet in one clean transfer; never farm it from an exchange deposit address.`,
      cost: 'under $3 of gas to fund',
      time: '10 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Check whether ${p.name} runs a points or rewards page of its own and, if it does, link this wallet there; if it does not, the on-chain position is the record.`,
      cost: 'nothing to check, and never pay anyone to claim for you',
      time: '10 minutes',
    },
    {
      text: `Repeat one qualifying action every week (a deposit, a borrow, a swap or a vote through the protocol's own interface), varying the day and the amount slightly.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity spans more than one weekly snapshot of the protocol's users.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Log the wallet, the dates and every transaction hash in a farm log, and set a monthly reminder to re-check the protocol's token news before you unwind anything.`,
      cost: 'nothing but the log',
      time: '5 minutes, then 5 minutes a month',
    },
  ];
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const book = compBook(snapshot);
  const watch = new Set(snapshot.watchlist);
  const chosen = snapshot.protocols.filter((p) => watch.has(p.slug) || isRankable(p));
  const tvls = chosen.map((p) => p.tvl_usd).sort((a, b) => a - b);
  const beatPct = (tvl: number): number => {
    let lo = 0;
    let hi = tvls.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tvls[mid]! < tvl) lo = mid + 1;
      else hi = mid;
    }
    return tvls.length === 0 ? 0 : (lo / tvls.length) * 100;
  };
  const catChanges = new Map<string, number[]>();
  for (const p of snapshot.protocols) {
    if (p.category !== null && p.change_7d !== null && isPreToken(p)) {
      const list = catChanges.get(p.category) ?? [];
      list.push(p.change_7d);
      catChanges.set(p.category, list);
    }
  }
  const scored = chosen.map((p) => {
    const v = impliedValue(p, snapshot.as_of, book, model);
    // The radar score: a reading aid in five stated parts, each 0..1 of its weight.
    const scale = tvls.length === 0 ? 0 : beatPct(p.tvl_usd) / 100;
    const momentum = p.change_7d === null ? 0.4 : Math.min(1, Math.max(0, (p.change_7d + 20) / 70));
    const breadth = Math.min(p.chains.length, 8) / 8;
    const endurance = v.age === null ? 0.45 : Math.min(v.age, model.maturity_days) / model.maturity_days;
    const catMedian = p.category === null ? null : median(catChanges.get(p.category) ?? []);
    const heat = catMedian === null ? 0.4 : Math.min(1, Math.max(0, (catMedian + 10) / 40));
    const score = Math.round(35 * scale + 25 * momentum + 15 * breadth + 15 * endurance + 10 * heat);
    return { p, v, score, catMedian };
  });
  scored.sort((a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    score: s.score,
    tier: tierFor(s.score),
    reasons: reasonsFor(s.p, s.v, watch.has(s.p.slug), beatPct(s.p.tvl_usd), s.catMedian),
    risks: risksFor(s.p, s.v),
    model: {
      multiple: round4(s.v.multiple),
      multiple_source: s.v.source,
      comp_count: s.v.comps,
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(s.v.growthMult),
      maturity_multiplier: round4(s.v.maturityMult),
      age_days: s.v.age,
    },
    farm_steps: farmSteps(s.p, s.v.age).map(stepText),
  }));
}

/** The live-token protocols, by market cap, for the dashboard's evidence view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      multiple: liveMultiple(p) === null ? null : round4(liveMultiple(p)!),
    }));
}

/** Every category's evidence row: who waits, who trades, and the multiple the traders sit at. */
export function categoryStats(snapshot: Snapshot, book: CompBook): CategoryStat[] {
  const byCategory = new Map<string, { pre: number; live: number; changes: number[] }>();
  for (const p of snapshot.protocols) {
    if (p.category === null) continue;
    const entry = byCategory.get(p.category) ?? { pre: 0, live: 0, changes: [] };
    if (isPreToken(p)) {
      entry.pre += 1;
      if (p.change_7d !== null) entry.changes.push(p.change_7d);
    } else {
      entry.live += 1;
    }
    byCategory.set(p.category, entry);
  }
  return [...byCategory.entries()]
    .map(([category, e]) => ({
      category,
      family: FAMILIES[category] ?? null,
      pre_token: e.pre,
      live: e.live,
      comps: (book.byCategory.get(category) ?? []).length,
      median_multiple: median(book.byCategory.get(category) ?? []) === null ? null : round4(median(book.byCategory.get(category) ?? [])!),
      median_change_7d: median(e.changes) === null ? null : round4(median(e.changes)!),
    }))
    .sort((a, b) => b.pre_token - a.pre_token || (a.category < b.category ? -1 : 1));
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const book = compBook(snapshot);
  const live = liveRows(snapshot);
  const watch = new Set(snapshot.watchlist);
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((r) => !watch.has(r.slug)).length,
    live_size: live.length,
    universe_size: snapshot.protocols.length,
    comp_count: book.market.length,
    market_multiple: median(book.market) === null ? null : round4(median(book.market)!),
    rows: board.map((r) => ({
      rank: r.rank,
      slug: r.slug,
      name: r.name,
      category: r.category,
      chains: r.chains,
      tvl_usd: r.tvl_usd,
      change_7d: r.change_7d,
      age_days: r.age_days,
      implied_value_usd: r.implied_value_usd,
      score: r.score,
      tier: r.tier,
      watchlist: watch.has(r.slug),
      multiple: r.model.multiple,
      multiple_source: r.model.multiple_source,
      comp_count: r.model.comp_count,
      growth_multiplier: r.model.growth_multiplier,
      maturity_multiplier: r.model.maturity_multiplier,
      reasons: r.reasons,
      risks: r.risks,
      farm_steps: r.farm_steps,
    })),
    live,
    categories: categoryStats(snapshot, book),
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, value spread, farm steps, row shape. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `the board holds ${board.length} rows, outside the gate's 100..4000`;
  const slugs = new Set(board.map((r) => r.slug));
  if (slugs.size !== board.length) return 'a slug appears on the board twice';
  const known = new Set(snapshot.protocols.map((p) => p.slug));
  for (const r of board) if (!known.has(r.slug)) return `${r.slug} is not one of the snapshot's protocols`;
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    if (!r.name) return `${r.slug} has no name`;
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} has a farm step of ${t.length} characters once trimmed`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
