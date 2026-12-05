// Compass Radar's dashboard. It reads window.RADAR (written beside dashboard/ by main.ts) and
// renders four views from it: the ranked board, one protocol's detail, the evidence the model is
// priced from, and the method. Sorting, filtering and routing all happen here, in the page, from
// the one dataset: no fetch, no network, every figure traceable to the sealed snapshot.
(function () {
  'use strict';

  var DATA = window.RADAR;
  var app = document.getElementById('app');
  if (!DATA || !app) return;
  app.removeAttribute('aria-busy');

  // ---------- formatting ----------
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + n;
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return n.toFixed(n < 1 ? 4 : 3).replace(/0+$/, '').replace(/\.$/, '.0') + 'x';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // The snapshot names its source with an address in it; the page prints the words, not the address.
  function sourceWords() {
    return DATA.source.split(' ').filter(function (w) { return w.indexOf('://') === -1; }).join(' ');
  }

  var bySlug = {};
  DATA.rows.forEach(function (r) { bySlug[r.slug] = r; });
  var marketMultiple = DATA.market_multiple;
  var keepFocus = null;

  // ---------- routing ----------
  function parseRoute() {
    var hash = location.hash.replace(/^#\/?/, '');
    var qAt = hash.indexOf('?');
    var path = qAt === -1 ? hash : hash.slice(0, qAt);
    var params = new URLSearchParams(qAt === -1 ? '' : hash.slice(qAt + 1));
    var parts = path.split('/').filter(Boolean);
    return { parts: parts, params: params };
  }
  function boardHash(f) {
    var p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.cat && f.cat !== 'all') p.set('cat', f.cat);
    if (f.chain && f.chain !== 'all') p.set('chain', f.chain);
    if (f.tier && f.tier !== 'all') p.set('tier', f.tier);
    if (f.wl) p.set('wl', '1');
    if (f.min) p.set('min', f.min);
    if (f.sort && f.sort !== 'rank') p.set('sort', f.sort);
    if (f.dir) p.set('dir', f.dir);
    var s = p.toString();
    return '#/board' + (s ? '?' + s : '');
  }

  // ---------- chrome ----------
  function header(active) {
    var tabs = [
      ['board', 'The board', '#/board'],
      ['evidence', 'Evidence', '#/evidence'],
      ['method', 'Method', '#/method'],
    ];
    return (
      '<div class="topbar"><div class="brand"><div class="mark"></div><div>' +
      '<h1>COMPASS <span>RADAR</span></h1>' +
      '<div class="sub">Token launch radar: protocols that record no token yet, ranked by what one would be worth</div>' +
      '</div></div>' +
      '<div class="meta">Model <b>' + esc(DATA.model_version) + '</b> &middot; Snapshot <b>' + esc(DATA.as_of) + '</b><br>' +
      esc(sourceWords()) + '</div></div>' +
      '<nav class="tabs">' +
      tabs.map(function (t) {
        return '<a href="' + t[2] + '"' + (active === t[0] ? ' class="on"' : '') + '>' + t[1] + '</a>';
      }).join('') +
      '</nav>'
    );
  }
  function stats() {
    var items = [
      [String(DATA.universe_size), 'protocols scanned'],
      [String(DATA.watchlist_size), 'watchlist covered'],
      [String(DATA.board_size), 'pre-token rows ranked'],
      [String(DATA.comp_count), 'live tokens pricing it'],
      [marketMultiple === null ? 'n/a' : '<em>' + fmtMult(marketMultiple) + '</em>', 'median live multiple'],
    ];
    return '<div class="stats">' + items.map(function (i) {
      return '<div class="stat"><div class="n">' + i[0] + '</div><div class="l">' + i[1] + '</div></div>';
    }).join('') + '</div>';
  }

  // ---------- board ----------
  function boardView(route) {
    var f = {
      q: route.params.get('q') || '',
      cat: route.params.get('cat') || 'all',
      chain: route.params.get('chain') || 'all',
      tier: route.params.get('tier') || 'all',
      wl: route.params.get('wl') === '1',
      min: route.params.get('min') || '',
      sort: route.params.get('sort') || 'rank',
      dir: route.params.get('dir') || '',
    };
    var cats = [];
    var chains = [];
    var tiers = [];
    DATA.rows.forEach(function (r) {
      if (r.category && cats.indexOf(r.category) === -1) cats.push(r.category);
      if (tiers.indexOf(r.tier) === -1) tiers.push(r.tier);
      r.chains.forEach(function (c) { if (chains.indexOf(c) === -1) chains.push(c); });
    });
    cats.sort(); chains.sort();
    var rows = DATA.rows.filter(function (r) {
      if (f.wl && !r.watchlist) return false;
      if (f.cat !== 'all' && r.category !== f.cat) return false;
      if (f.chain !== 'all' && r.chains.indexOf(f.chain) === -1) return false;
      if (f.tier !== 'all' && r.tier !== f.tier) return false;
      if (f.min && r.tvl_usd < Number(f.min) * 1e6) return false;
      if (f.q) {
        var q = f.q.toLowerCase();
        if (r.name.toLowerCase().indexOf(q) === -1 && r.slug.indexOf(q) === -1) return false;
      }
      return true;
    });
    var dirSign = f.dir === 'asc' ? 1 : -1;
    var key = {
      rank: function (r) { return r.rank; },
      tvl: function (r) { return r.tvl_usd; },
      change: function (r) { return r.change_7d === null ? -1e9 : r.change_7d; },
      age: function (r) { return r.age_days === null ? -1 : r.age_days; },
      implied: function (r) { return r.implied_value_usd; },
      score: function (r) { return r.score; },
      multiple: function (r) { return r.multiple; },
    }[f.sort] || function (r) { return r.rank; };
    rows = rows.slice().sort(function (a, b) {
      var d = (key(a) - key(b)) * (f.sort === 'rank' ? 1 : dirSign);
      return d !== 0 ? d : a.rank - b.rank;
    });

    function opts(list, cur, allLabel) {
      return '<option value="all">' + allLabel + '</option>' + list.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(v) + '</option>';
      }).join('');
    }
    function th(label, k, cls) {
      var on = f.sort === k;
      return '<th class="' + (cls || '') + (on ? ' sorted' : '') + '" data-sort="' + k + '">' + label + (on ? (f.dir === 'asc' ? ' &uarr;' : ' &darr;') : '') + '</th>';
    }
    var body = rows.map(function (r) {
      var chg = r.change_7d === null ? 'flat' : r.change_7d > 0.05 ? 'pos' : r.change_7d < -0.05 ? 'neg' : 'flat';
      var tierBadge = r.tier === 'Prime target' ? '<span class="badge prime">Prime</span>'
        : r.tier === 'Strong watch' ? '<span class="badge strong">Strong</span>' : '';
      return '<tr data-slug="' + esc(r.slug) + '">' +
        '<td class="rank">' + r.rank + '</td>' +
        '<td class="l"><span class="name">' + esc(r.name) + '</span>' +
        (r.watchlist ? '<span class="badge wl">Watchlist</span>' : '') + tierBadge +
        '<span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td class="l">' + esc(r.category || 'Uncategorised') + '</td>' +
        '<td class="l hide-m">' + esc(r.chains.slice(0, 2).join(', ')) + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td>' +
        '<td class="num ' + chg + '">' + fmtPct(r.change_7d) + '</td>' +
        '<td class="num hide-m">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num">' + fmtMult(r.multiple) + '<span class="src">' + r.multiple_source + ' &middot; ' + r.comp_count + ' comps</span></td>' +
        '<td class="num"><b>' + fmtUsd(r.implied_value_usd) + '</b></td>' +
        '<td><span class="score"><span class="bar"><i style="width:' + r.score + '%"></i></span>' + r.score + '</span></td>' +
        '</tr>';
    }).join('');

    app.innerHTML = header('board') + '<section class="view">' + stats() +
      '<div class="filters">' +
      '<input type="search" id="f-q" placeholder="Search name or slug" value="' + esc(f.q) + '">' +
      '<select id="f-cat">' + opts(cats, f.cat, 'All categories') + '</select>' +
      '<select id="f-chain">' + opts(chains, f.chain, 'All chains') + '</select>' +
      '<select id="f-tier">' + opts(tiers, f.tier, 'All tiers') + '</select>' +
      '<select id="f-min">' +
      '<option value="">Any TVL</option>' +
      [['10', 'TVL &ge; $10M'], ['50', 'TVL &ge; $50M'], ['100', 'TVL &ge; $100M'], ['500', 'TVL &ge; $500M']].map(function (o) {
        return '<option value="' + o[0] + '"' + (f.min === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>' +
      '<label class="check"><input type="checkbox" id="f-wl"' + (f.wl ? ' checked' : '') + '> Watchlist only</label>' +
      '<button id="f-reset" type="button">Reset</button>' +
      '<span class="count">' + rows.length + ' of ' + DATA.rows.length + ' rows</span>' +
      '</div>' +
      (rows.length === 0
        ? '<div class="empty">No protocol matches these filters. Loosen one and the radar widens again.</div>'
        : '<table class="board"><thead><tr>' +
          th('#', 'rank') + th('Protocol', 'rank', 'l') + '<th class="l">Category</th><th class="l hide-m">Chains</th>' +
          th('TVL', 'tvl') + th('7d', 'change') + th('Age', 'age', 'hide-m') + th('Multiple', 'multiple') +
          th('Implied value', 'implied') + th('Score', 'score') +
          '</tr></thead><tbody>' + body + '</tbody></table>') +
      '<p class="note">Implied value is this radar\'s own claim: TVL priced at the multiple its live peers trade at, adjusted for the week\'s growth and the length of its tokenless run. It is not a prediction that a token will be issued. A protocol here "records no token" on DefiLlama\'s record as of ' + esc(DATA.as_of) + '; the record is evidence, not proof.</p>' +
      '</section>';
    app.setAttribute('data-view', 'board');

    function apply(patch) {
      var next = Object.assign({}, f, patch);
      location.hash = boardHash(next);
    }
    document.getElementById('f-q').addEventListener('input', function (e) { keepFocus = 'q'; apply({ q: e.target.value }); });
    document.getElementById('f-cat').addEventListener('change', function (e) { apply({ cat: e.target.value }); });
    document.getElementById('f-chain').addEventListener('change', function (e) { apply({ chain: e.target.value }); });
    document.getElementById('f-tier').addEventListener('change', function (e) { apply({ tier: e.target.value }); });
    document.getElementById('f-min').addEventListener('change', function (e) { apply({ min: e.target.value }); });
    document.getElementById('f-wl').addEventListener('change', function (e) { apply({ wl: e.target.checked }); });
    document.getElementById('f-reset').addEventListener('click', function () { location.hash = '#/board'; });
    app.querySelectorAll('th[data-sort]').forEach(function (t) {
      t.addEventListener('click', function () {
        var k = t.getAttribute('data-sort');
        if (k === 'rank') { apply({ sort: 'rank', dir: '' }); return; }
        var nd = f.sort === k && f.dir !== 'asc' ? 'asc' : 'desc';
        apply({ sort: k, dir: nd === 'desc' ? '' : 'asc' });
      });
    });
    app.querySelectorAll('tr[data-slug]').forEach(function (tr) {
      tr.addEventListener('click', function () { location.hash = '#/detail/' + tr.getAttribute('data-slug'); });
    });
    if (keepFocus === 'q') {
      var q = document.getElementById('f-q');
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
      keepFocus = null;
    }
  }

  // ---------- detail ----------
  function stepParts(s) {
    var ci = s.indexOf(' Cost: ');
    var ti = s.indexOf(' Time: ');
    if (ci === -1 || ti === -1) return { text: s, ct: '' };
    return { text: s.slice(0, ci), ct: 'Cost: ' + s.slice(ci + 7, ti) + ' &middot; Time: ' + s.slice(ti + 7) };
  }
  function detailView(slug) {
    var r = bySlug[slug];
    if (!r) { location.hash = '#/board'; return; }
    var peers = DATA.rows.filter(function (x) { return x.category === r.category && x.slug !== r.slug; }).slice(0, 6);
    var livePeers = DATA.live.filter(function (x) { return x.category === r.category; }).slice(0, 5);
    var catStat = null;
    DATA.categories.forEach(function (c) { if (c.category === r.category) catStat = c; });
    var base = Math.round(r.tvl_usd * r.multiple);
    var afterGrowth = Math.round(base * r.growth_multiplier);
    app.innerHTML = header('board') + '<section class="view">' +
      '<a class="back" href="#/board">&larr; Back to the board</a>' +
      '<div class="detail-head"><h2>' + esc(r.name) + '</h2>' +
      (r.watchlist ? '<span class="badge wl">Watchlist</span>' : '') +
      '<span class="badge">' + esc(r.tier) + '</span>' +
      '<span class="cat">' + esc(r.category || 'Uncategorised') + ' &middot; rank #' + r.rank + ' of ' + DATA.rows.length + ' &middot; ' + esc(r.slug) + '</span></div>' +
      '<div class="kpis">' +
      [['TVL held', fmtUsd(r.tvl_usd)], ['Implied value', fmtUsd(r.implied_value_usd)], ['Radar score', r.score + ' / 100'], ['Tokenless run', fmtAge(r.age_days)]].map(function (k) {
        return '<div class="kpi"><div class="n">' + k[1] + '</div><div class="l">' + k[0] + '</div></div>';
      }).join('') + '</div>' +
      '<div class="cols">' +
      '<div><h3 class="sec">Why it ranks here</h3><ul class="reasons">' +
      r.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      (r.risks.length ? '<h3 class="sec">Handle with care</h3><ul class="risks">' + r.risks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<h3 class="sec">Where it runs</h3><p class="peers">' + (r.chains.length ? esc(r.chains.join(', ')) : 'No chain on record') +
      ' &middot; seven-day TVL change <b class="' + (r.change_7d === null ? 'flat' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + fmtPct(r.change_7d) + '</b></p></div>' +
      '<div><h3 class="sec">The valuation, step by step</h3><table class="kv">' +
      '<tr><td>TVL on the snapshot</td><td class="n">' + fmtUsd(r.tvl_usd) + '</td></tr>' +
      '<tr><td>Peer multiple (' + r.multiple_source + ', ' + r.comp_count + ' live comps)</td><td class="n">x ' + fmtMult(r.multiple) + '</td></tr>' +
      '<tr><td>TVL priced at the peer multiple</td><td class="n">' + fmtUsd(base) + '</td></tr>' +
      '<tr><td>Growth adjustment (7d ' + fmtPct(r.change_7d) + ')</td><td class="n">x ' + r.growth_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td>After growth</td><td class="n">' + fmtUsd(afterGrowth) + '</td></tr>' +
      '<tr><td>Maturity adjustment (' + fmtAge(r.age_days) + ' with no token)</td><td class="n">x ' + r.maturity_multiplier.toFixed(4) + '</td></tr>' +
      '<tr class="total"><td>Implied value</td><td class="n">' + fmtUsd(r.implied_value_usd) + '</td></tr></table>' +
      (catStat ? '<p class="peers">Category evidence: ' + catStat.pre_token + ' pre-token protocols share this category; ' + catStat.comps + ' of its live tokens carry both a market cap and TVL' +
        (r.multiple_source === 'category'
          ? ', and they price this row at their median ' + fmtMult(r.multiple) + '.'
          : ' (median ' + fmtMult(catStat.median_multiple) + '), too few to price from alone, so this row is priced from its ' + r.multiple_source + ': ' + r.comp_count + ' live comps at a median ' + fmtMult(r.multiple) + '.') +
        ' Median seven-day change across the category: ' + fmtPct(catStat.median_change_7d) + '.</p>' : '') +
      '</div>' +
      '<div class="full"><h3 class="sec">The farm plan</h3><ol class="steps">' +
      r.farm_steps.map(function (s) {
        var p = stepParts(s);
        return '<li>' + esc(p.text) + (p.ct ? '<span class="ct">' + p.ct + '</span>' : '') + '</li>';
      }).join('') + '</ol></div>' +
      '<div class="full"><h3 class="sec">Ranked beside it</h3><p class="peers">' +
      (peers.length ? peers.map(function (x) { return '<a href="#/detail/' + esc(x.slug) + '">#' + x.rank + ' ' + esc(x.name) + ' (' + fmtUsd(x.implied_value_usd) + ')</a>'; }).join('') : 'No other pre-token protocol shares its category.') +
      '</p>' +
      (livePeers.length ? '<h3 class="sec">Live tokens in its category</h3><p class="peers">' + livePeers.map(function (x) {
        return esc(x.name) + ' &mdash; mcap ' + fmtUsd(x.mcap_usd) + ', ' + fmtMult(x.multiple) + ' of TVL';
      }).join(' &middot; ') + '</p>' : '') +
      '</div></div></section>';
    app.setAttribute('data-view', 'detail');
    window.scrollTo(0, 0);
  }

  // ---------- evidence ----------
  function evidenceView() {
    var catRows = DATA.categories.map(function (c) {
      return '<tr><td class="l"><b>' + esc(c.category) + '</b></td><td class="l">' + esc(c.family || '—') + '</td>' +
        '<td>' + c.pre_token + '</td><td>' + c.live + '</td><td>' + c.comps + '</td>' +
        '<td>' + fmtMult(c.median_multiple) + '</td>' +
        '<td class="' + (c.median_change_7d === null ? 'flat' : c.median_change_7d >= 0 ? 'pos' : 'neg') + '">' + fmtPct(c.median_change_7d) + '</td></tr>';
    }).join('');
    var liveRows = DATA.live.map(function (r) {
      return '<tr><td class="l"><span class="name">' + esc(r.name) + '</span><span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td class="l">' + esc(r.category || 'Uncategorised') + '</td>' +
        '<td>' + fmtUsd(r.tvl_usd) + '</td><td>' + fmtUsd(r.mcap_usd) + '</td>' +
        '<td>' + fmtMult(r.multiple) + '</td>' +
        '<td class="' + (r.change_7d === null ? 'flat' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + fmtPct(r.change_7d) + '</td></tr>';
    }).join('');
    app.innerHTML = header('evidence') + '<section class="view">' + stats() +
      '<h3 class="sec">Categories: who waits, who trades, at what multiple</h3>' +
      '<p class="note" style="margin:0 0 10px">A pre-token protocol is priced from the live tokens in its own category when at least ' + DATA.model.min_category_comps + ' of them carry both a market cap and TVL; from its category family when at least ' + DATA.model.min_family_comps + ' do; otherwise from the whole market. This table is that evidence, unedited.</p>' +
      '<table class="plain"><thead><tr><th class="l">Category</th><th class="l">Family</th><th>Pre-token</th><th>Live</th><th>Comps</th><th>Median multiple</th><th>Median 7d</th></tr></thead><tbody>' + catRows + '</tbody></table>' +
      '<h3 class="sec" style="margin-top:22px">The largest live tokens: the market the radar prices from</h3>' +
      '<table class="plain"><thead><tr><th class="l">Protocol</th><th class="l">Category</th><th>TVL</th><th>Market cap</th><th>Multiple</th><th>7d</th></tr></thead><tbody>' + liveRows + '</tbody></table>' +
      '<p class="note">Live tokens are never ranked by this radar: their value is the market\'s, not a model\'s. They appear here only as the comparable evidence each pre-token row is priced from.</p>' +
      '</section>';
    app.setAttribute('data-view', 'evidence');
  }

  // ---------- method ----------
  function methodView() {
    var m = DATA.model;
    app.innerHTML = header('method') + '<section class="view method">' +
      '<h3 class="sec">What this radar does</h3>' +
      '<p>Compass Radar reads one sealed snapshot of the protocol universe (DefiLlama\'s record, fetched ' + esc(DATA.as_of) + ') and ranks every protocol that records no token yet by an implied value: what a token would be worth if the protocol\'s record stayed exactly as it is. It does not predict whether or when a token is issued. Each row then carries the concrete steps to farm that protocol before a launch, with what they cost and how long they take.</p>' +
      '<h3 class="sec">The value model (' + esc(DATA.model_version) + ')</h3>' +
      '<div class="formula">implied = TVL x peer multiple x growth multiplier x maturity multiplier</div>' +
      '<ul>' +
      '<li><b>Peer multiple.</b> For the protocol\'s category, the median of market cap over TVL across its live tokens. A category needs ' + m.min_category_comps + ' such tokens to price its own; below that the model falls back to the category\'s family (' + m.min_family_comps + '+ tokens), then to the whole market. Every row states which set priced it and how many tokens stand behind the number.</li>' +
      '<li><b>Growth.</b> The seven-day TVL change, clamped to [' + m.growth_floor + '%, +' + m.growth_cap + '%], moves the value by that change times ' + m.growth_weight + '. An unreported change reads as flat: the model never invents a figure the snapshot does not carry.</li>' +
      '<li><b>Maturity.</b> A protocol that has run longer with no token has more launch overhang: the term runs from ' + m.maturity_base + ' up to ' + (m.maturity_base + m.maturity_span).toFixed(2) + ' across ' + m.maturity_days + ' days tracked. An unknown listing date takes the neutral ' + m.unknown_age_multiplier + '.</li>' +
      '</ul>' +
      '<h3 class="sec">Coverage</h3>' +
      '<p>The board covers the snapshot\'s whole watchlist (TVL at or above ' + fmtUsd(DATA.floor_usd) + ', no token recorded, not a wrapped, staked or bridged product of a token that trades) and then keeps going: the same not-a-product screen is applied at every size, and every pre-token protocol that passes it is ranked too, because the floor is where the house\'s reading started, not where a radar stops. Wrapped and staked products of tokens that already trade (a wrapped Bitcoin, an exchange\'s staked ether) are not launches waiting to happen, so they are screened out at $5M exactly as at $50M. Protocols whose token already trades are set apart on the Evidence view and are never ranked.</p>' +
      '<h3 class="sec">The radar score</h3>' +
      '<p>The score (0-100) is a reading aid beside the rank, never the rank itself: 35 points for TVL scale against the board, 25 for seven-day momentum, 15 for chain breadth, 15 for the length of the tokenless run, 10 for its category\'s median momentum. Bands: 70 and up is a Prime target, 50 a Strong watch, 32 a Watch, below that an Early signal.</p>' +
      '<h3 class="sec">Farm plans</h3>' +
      '<p>Each plan is generated from the protocol\'s own record: its category decides the core action, its first chain where the wallet works, its TVL the capital a position needs, its age how long to hold. One wallet per protocol, real usage spread over weeks, and a written log: the habits that survive both a long wait and a sybil screen.</p>' +
      '<h3 class="sec">Reading the record honestly</h3>' +
      '<p>The snapshot says a protocol <i>records</i> no token; it cannot prove none exists, and a record can lag a launch. Implied values are this entry\'s own claims, computed only from the snapshot\'s figures, with no name ever special-cased: one function values every row. When the record is thin (no category, no change figure, no listing date), the row says so under Handle with care rather than papering over it.</p>' +
      '</section>';
    app.setAttribute('data-view', 'method');
  }

  // ---------- dispatch ----------
  function render() {
    var route = parseRoute();
    var head = route.parts[0] || 'board';
    if (head === 'detail' && route.parts[1]) detailView(decodeURIComponent(route.parts[1]));
    else if (head === 'evidence') evidenceView();
    else if (head === 'method') methodView();
    else boardView(route);
  }
  window.addEventListener('hashchange', render);
  render();
})();
