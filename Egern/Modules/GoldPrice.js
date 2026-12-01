// 贵金属行情看板（Egern 透明玻璃版 v2）
// - 默认中号：国际黄金 / 国际白银 / 上海黄金 / 上海白银（统一人民币/克）
// - 大号：增加单品种近 30 日价格走势图，通过参数 CHART_TARGET 四选一（默认国际黄金）
// - 核心数据：实时单价 + 今日涨跌幅 + 30日均价（去除冗余差价）
// - 样式：glass 透明底（根容器不设背景，半透明磁贴）/ classic 深色渐变底

const PAGE_URL = "https://www.ip138.com/gold/";
const EM_UT = "fa5fd1943c7b386f172d6893dbfba10b";
const OZ_TO_GRAM = 31.1034768;

const UA_MOBILE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

const MARKETS_IP138 = [
  "国际黄金现货",
  "国际白银现货",
  "上海黄金现货",
  "上海白银现货",
];

const METAL_META = {
  intl_gold: { title: "国际黄金", kind: "gold", ip138Key: "国际黄金现货" },
  intl_silver: { title: "国际白银", kind: "silver", ip138Key: "国际白银现货" },
  sh_gold: { title: "上海黄金", kind: "gold", ip138Key: "上海黄金现货" },
  sh_silver: { title: "上海白银", kind: "silver", ip138Key: "上海白银现货" },
};

function getTheme(style, colorMode) {
  const isGlass = style !== "classic";
  const cnColor = colorMode === "cn"; // true: 红涨绿跌, false: 绿涨红跌

  const upLight = cnColor ? "#D93025" : "#15803D";
  const upDark = cnColor ? "#FF453A" : "#30D158";
  const downLight = cnColor ? "#15803D" : "#D93025";
  const downDark = cnColor ? "#30D158" : "#FF453A";

  const upBgLight = cnColor
    ? "rgba(217, 48, 37, 0.13)"
    : "rgba(21, 128, 61, 0.13)";
  const upBgDark = cnColor
    ? "rgba(255, 69, 58, 0.20)"
    : "rgba(48, 209, 88, 0.20)";
  const downBgLight = cnColor
    ? "rgba(21, 128, 61, 0.13)"
    : "rgba(217, 48, 37, 0.13)";
  const downBgDark = cnColor
    ? "rgba(48, 209, 88, 0.20)"
    : "rgba(255, 69, 58, 0.20)";

  if (isGlass) {
    return {
      isGlass: true,
      title: { light: "#1C1C1E", dark: "#FFFFFF" },
      sub: { light: "#5C5C60", dark: "#EBEBF5A8" },
      muted: { light: "#8E8E93", dark: "#EBEBF56E" },
      gold: { light: "#A87300", dark: "#FFD60A" },
      goldSoft: {
        light: "rgba(184, 134, 11, 0.28)",
        dark: "rgba(255, 214, 10, 0.26)",
      },
      goldMid: {
        light: "rgba(184, 134, 11, 0.66)",
        dark: "rgba(255, 214, 10, 0.68)",
      },
      goldActiveBorder: {
        light: "rgba(168, 115, 0, 0.55)",
        dark: "rgba(255, 214, 10, 0.60)",
      },
      silver: { light: "#334155", dark: "#E2E8F0" },
      silverAccent: { light: "#0284C7", dark: "#7DD3FC" },
      silverSoft: {
        light: "rgba(2, 132, 199, 0.24)",
        dark: "rgba(125, 211, 252, 0.24)",
      },
      silverMid: {
        light: "rgba(2, 132, 199, 0.62)",
        dark: "rgba(125, 211, 252, 0.65)",
      },
      silverActiveBorder: {
        light: "rgba(2, 132, 199, 0.55)",
        dark: "rgba(125, 211, 252, 0.60)",
      },
      cardGoldBg: {
        light: "rgba(217, 155, 0, 0.08)",
        dark: "rgba(255, 214, 10, 0.09)",
      },
      cardSilverBg: {
        light: "rgba(56, 139, 253, 0.07)",
        dark: "rgba(148, 163, 184, 0.10)",
      },
      cardBg: {
        light: "rgba(120, 120, 128, 0.08)",
        dark: "rgba(255, 255, 255, 0.07)",
      },
      cardBorder: {
        light: "rgba(0, 0, 0, 0.07)",
        dark: "rgba(255, 255, 255, 0.13)",
      },
      pillBg: {
        light: "rgba(0, 0, 0, 0.06)",
        dark: "rgba(255, 255, 255, 0.10)",
      },
      up: { light: upLight, dark: upDark },
      down: { light: downLight, dark: downDark },
      upBg: { light: upBgLight, dark: upBgDark },
      downBg: { light: downBgLight, dark: downBgDark },
    };
  }

  return {
    isGlass: false,
    title: "#FFFFFF",
    sub: "#CBD5E1",
    muted: "#94A3B8",
    gold: "#FFD60A",
    goldSoft: "rgba(255, 214, 10, 0.26)",
    goldMid: "rgba(255, 214, 10, 0.68)",
    goldActiveBorder: "rgba(255, 214, 10, 0.60)",
    silver: "#F1F5F9",
    silverAccent: "#7DD3FC",
    silverSoft: "rgba(125, 211, 252, 0.25)",
    silverMid: "rgba(125, 211, 252, 0.65)",
    silverActiveBorder: "rgba(125, 211, 252, 0.60)",
    cardGoldBg: "rgba(255, 214, 10, 0.08)",
    cardSilverBg: "rgba(125, 211, 252, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.06)",
    cardBorder: "rgba(255, 255, 255, 0.10)",
    pillBg: "rgba(255, 255, 255, 0.10)",
    up: upDark,
    down: downDark,
    upBg: upBgDark,
    downBg: downBgDark,
  };
}

function withRootBg(widget, theme) {
  if (!theme.isGlass) {
    widget.backgroundGradient = {
      type: "linear",
      colors: ["#0E1124", "#171C3A", "#222952"],
      stops: [0, 0.55, 1],
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 1, y: 1 },
    };
  }
  return widget;
}

function toNum(v) {
  if (v === null || v === undefined || v === "" || v === "-") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function avg(arr) {
  if (!arr || arr.length === 0) return null;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
}

function priceText(v) {
  return v === null || !Number.isFinite(v) ? "--" : "¥" + round2(v).toFixed(2);
}

function pctText(v) {
  if (v === null || !Number.isFinite(v)) return "--";
  const x = round2(v);
  return (x >= 0 ? "+" : "") + x.toFixed(2) + "%";
}

function calcDiffPct(curr, base) {
  if (curr === null || base === null || base <= 0) return null;
  return ((curr - base) / base) * 100;
}

function normalizeShSilver(v) {
  if (v === null) return null;
  // 金交所 Ag(T+D) 与上期所沪银均为 元/千克，自动换算为 元/克
  return v > 200 ? v / 1000 : v;
}

function getBjtDateStr() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

function formatNowHM() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return h + ":" + m;
}

function formatDateMD(str) {
  if (!str || str.length < 10) return "";
  return str.slice(5, 10);
}

async function readText(resp) {
  try {
    if (!resp) return "";
    if (typeof resp === "string") return resp;
    if (typeof resp.text === "function") {
      const t = await resp.text();
      if (typeof t === "string") return t;
    }
    if (typeof resp.body === "string") return resp.body;
    if (resp.body && typeof resp.body.text === "function") {
      const t2 = await resp.body.text();
      if (typeof t2 === "string") return t2;
    }
    if (typeof resp.data === "string") return resp.data;
  } catch (e) {
    console.log("【贵金属】readText失败: " + (e && e.message ? e.message : e));
  }
  return "";
}

async function httpGetText(ctx, url, referer, timeoutMs) {
  const headers = { "User-Agent": UA_MOBILE };
  if (referer) headers.Referer = referer;
  const resp = await ctx.http.get(url, {
    timeout: timeoutMs || 9000,
    headers,
  });
  return await readText(resp);
}

// ==================== 1. 实时行情与汇率 ====================

async function fetchEastmoneyRealtime(ctx) {
  const map = {};
  try {
    const secids =
      "122.XAU,122.XAG,118.AU9999,118.AUTD,118.AGTD,113.aum,113.agm,133.USDCNH";
    const url =
      "https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&invt=2&ut=" +
      EM_UT +
      "&fields=f12,f13,f2,f3,f18&secids=" +
      secids;
    const t = await httpGetText(ctx, url, "https://quote.eastmoney.com/", 8000);
    const j = JSON.parse(t);
    const diff = j && j.data ? j.data.diff : null;
    const list = Array.isArray(diff) ? diff : Object.values(diff || {});
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it || it.f12 === undefined || it.f13 === undefined) continue;
      const key = String(it.f13) + "." + String(it.f12);
      const price = toNum(it.f2);
      const prevClose = toNum(it.f18);
      const chgPct = toNum(it.f3);
      map[key] = {
        price: price !== null ? price : prevClose,
        prevClose,
        chgPct,
      };
    }
  } catch (e) {
    console.log("【贵金属】东财实时批量接口失败");
  }
  return map;
}

async function fetchIp138Data(ctx) {
  try {
    const html = await httpGetText(
      ctx,
      PAGE_URL,
      "https://www.ip138.com/",
      9000,
    );
    if (!html || html.length < 500) return { markets: {}, update: "" };
    const markets = {};
    for (let i = 0; i < MARKETS_IP138.length; i++) {
      const n = MARKETS_IP138[i];
      const re = new RegExp(
        "<td>\\s*" +
          n +
          '\\s*<\\/td>[\\s\\S]{0,500}?<span class="value">([\\d.]+)<\\/span>[\\s\\S]{0,260}?<span class="value">([\\d.]+)<\\/span>',
      );
      const m = html.match(re);
      if (m) {
        markets[n] = {
          tradeRaw: toNum(m[1]),
          cnyPerGram: toNum(m[2]),
        };
      }
    }
    const um = html.match(
      /<span>\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s*<\/span>/,
    );
    return { markets, update: um ? um[1] : "" };
  } catch (e) {
    console.log("【贵金属】ip138获取失败");
    return { markets: {}, update: "" };
  }
}

async function fetchFallbackFx(ctx) {
  // 备选1：新浪离岸人民币
  try {
    const t = await httpGetText(
      ctx,
      "https://hq.sinajs.cn/list=fx_susdcnh",
      "https://finance.sina.com.cn/",
      6000,
    );
    const m = t.match(/"([^"]+)"/);
    if (m && m[1]) {
      const p = m[1].split(",");
      const v = toNum(p[1]) || toNum(p[8]);
      if (v !== null && v > 5 && v < 10) return v;
    }
  } catch (e) {}

  // 备选2：Yahoo Finance USD/CNY
  try {
    const t = await httpGetText(
      ctx,
      "https://query1.finance.yahoo.com/v8/finance/chart/CNY=X?range=5d&interval=1d",
      "https://finance.yahoo.com/",
      7000,
    );
    const j = JSON.parse(t);
    const closes =
      j &&
      j.chart &&
      j.chart.result &&
      j.chart.result[0] &&
      j.chart.result[0].indicators &&
      j.chart.result[0].indicators.quote &&
      j.chart.result[0].indicators.quote[0]
        ? j.chart.result[0].indicators.quote[0].close
        : [];
    for (let i = closes.length - 1; i >= 0; i--) {
      const v = toNum(closes[i]);
      if (v !== null && v > 5 && v < 10) return v;
    }
  } catch (e) {}

  return null;
}

async function resolveFx(ctx, emMap, ipMarkets) {
  // 1) 东财实时 USDCNH
  const emFx = emMap["133.USDCNH"] ? emMap["133.USDCNH"].price : null;
  if (emFx !== null) {
    const val = emFx > 100 ? emFx / 10000 : emFx;
    if (val > 5 && val < 10) return val;
  }
  // 2) 由 ip138 国际黄金/白银双币报价直接反推（零额外请求且完全精确）
  const ig = ipMarkets["国际黄金现货"];
  if (ig && ig.tradeRaw > 0 && ig.cnyPerGram > 0) {
    const derived = (ig.cnyPerGram * OZ_TO_GRAM) / ig.tradeRaw;
    if (derived > 5 && derived < 10) return derived;
  }
  const is = ipMarkets["国际白银现货"];
  if (is && is.tradeRaw > 0 && is.cnyPerGram > 0) {
    const derived = (is.cnyPerGram * OZ_TO_GRAM) / is.tradeRaw;
    if (derived > 5 && derived < 10) return derived;
  }
  // 3) 新浪 / Yahoo 汇率兜底
  return await fetchFallbackFx(ctx);
}

// ==================== 2. 近 30 日 K 线（多源容错） ====================

async function fetchEmKline(ctx, secid) {
  try {
    const url =
      "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" +
      secid +
      "&ut=" +
      EM_UT +
      "&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56&klt=101&fqt=0&lmt=32&end=20500101";
    const t = await httpGetText(ctx, url, "https://quote.eastmoney.com/", 8000);
    const j = JSON.parse(t);
    const lines = j && j.data && j.data.klines ? j.data.klines : null;
    if (!lines || lines.length < 5) return [];
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const p = String(lines[i]).split(",");
      if (p.length < 3) continue;
      const v = toNum(p[2]);
      if (v !== null && v > 0) out.push({ date: p[0], value: v });
    }
    return out;
  } catch (e) {
    return [];
  }
}

async function fetchSinaKline(ctx, symbol, isGlobal) {
  try {
    const endpoint = isGlobal
      ? "GlobalFuturesService.getGlobalFuturesDailyKLine"
      : "InnerFuturesNewService.getDailyKLine";
    const url =
      "https://stock2.finance.sina.com.cn/futures/api/jsonp.php/cb=/" +
      endpoint +
      "?symbol=" +
      symbol;
    const t = await httpGetText(
      ctx,
      url,
      "https://finance.sina.com.cn/",
      8000,
    );
    const sIdx = t.indexOf("[");
    const eIdx = t.lastIndexOf("]");
    if (sIdx === -1 || eIdx <= sIdx) return [];
    const arr = JSON.parse(t.slice(sIdx, eIdx + 1));
    if (!Array.isArray(arr) || arr.length < 5) return [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const it = arr[i];
      if (!it) continue;
      const d = it.date || it.d;
      const v = toNum(it.close !== undefined ? it.close : it.c);
      if (d && v !== null && v > 0) out.push({ date: String(d), value: v });
    }
    return out;
  } catch (e) {
    return [];
  }
}

async function fetchYahooKline(ctx, symbol) {
  try {
    const url =
      "https://query1.finance.yahoo.com/v8/finance/chart/" +
      encodeURIComponent(symbol) +
      "?range=3mo&interval=1d";
    const t = await httpGetText(ctx, url, "https://finance.yahoo.com/", 8000);
    const j = JSON.parse(t);
    const res = j && j.chart && j.chart.result ? j.chart.result[0] : null;
    const ts = res && res.timestamp ? res.timestamp : [];
    const closes =
      res &&
      res.indicators &&
      res.indicators.quote &&
      res.indicators.quote[0]
        ? res.indicators.quote[0].close
        : [];
    if (!ts.length || !closes.length) return [];
    const out = [];
    for (let i = 0; i < ts.length; i++) {
      const v = toNum(closes[i]);
      if (v === null || v <= 0) continue;
      const dateStr = new Date((ts[i] + 8 * 3600) * 1000)
        .toISOString()
        .slice(0, 10);
      out.push({ date: dateStr, value: v });
    }
    return out;
  } catch (e) {
    return [];
  }
}

function convertAndTrimSeries(raw, converter) {
  if (!raw || raw.length === 0) return [];
  const list = [];
  for (let i = 0; i < raw.length; i++) {
    const v = converter(raw[i].value);
    if (v !== null && v > 0) {
      list.push({ date: raw[i].date, value: round2(v) });
    }
  }
  list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return list.slice(-30);
}

async function fetchMetalSeries30(ctx, key, fx) {
  const toCnyGramFromUsdOz = (v) =>
    fx && fx > 0 ? (v * fx) / OZ_TO_GRAM : null;
  const identity = (v) => v;

  if (key === "intl_gold") {
    let raw = await fetchEmKline(ctx, "122.XAU");
    if (raw.length < 5) raw = await fetchEmKline(ctx, "101.GC00Y");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "GC", true);
    if (raw.length < 5) raw = await fetchYahooKline(ctx, "GC=F");
    return convertAndTrimSeries(raw, toCnyGramFromUsdOz);
  }

  if (key === "intl_silver") {
    let raw = await fetchEmKline(ctx, "122.XAG");
    if (raw.length < 5) raw = await fetchEmKline(ctx, "101.SI00Y");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "SI", true);
    if (raw.length < 5) raw = await fetchYahooKline(ctx, "SI=F");
    return convertAndTrimSeries(raw, toCnyGramFromUsdOz);
  }

  if (key === "sh_gold") {
    let raw = await fetchEmKline(ctx, "118.AU9999");
    if (raw.length < 5) raw = await fetchEmKline(ctx, "118.AUTD");
    if (raw.length < 5) raw = await fetchEmKline(ctx, "113.aum");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "AU0", false);
    return convertAndTrimSeries(raw, identity);
  }

  // sh_silver
  let raw = await fetchEmKline(ctx, "118.AGTD");
  if (raw.length < 5) raw = await fetchEmKline(ctx, "113.agm");
  if (raw.length < 5) raw = await fetchSinaKline(ctx, "AG0", false);
  return convertAndTrimSeries(raw, normalizeShSilver);
}

function buildTrendSummary(rawSeries, livePrice) {
  if (!rawSeries || rawSeries.length === 0) {
    return {
      series: [],
      min: null,
      max: null,
      avg30: null,
      change30Pct: null,
      prevClose: null,
    };
  }
  const series = rawSeries.map((x) => ({ date: x.date, value: x.value }));
  const todayStr = getBjtDateStr();

  if (livePrice !== null) {
    const last = series[series.length - 1];
    if (last.date === todayStr) {
      last.value = round2(livePrice);
    } else {
      series.push({ date: todayStr, value: round2(livePrice) });
      if (series.length > 30) series.shift();
    }
  }

  let min = series[0].value;
  let max = series[0].value;
  const vals = [];
  for (let i = 0; i < series.length; i++) {
    const v = series[i].value;
    if (v < min) min = v;
    if (v > max) max = v;
    vals.push(v);
  }
  const a = avg(vals);
  const prevClose =
    series.length >= 2 ? series[series.length - 2].value : null;

  return {
    series,
    min: round2(min),
    max: round2(max),
    avg30: a === null ? null : round2(a),
    change30Pct: calcDiffPct(series[series.length - 1].value, series[0].value),
    prevClose,
  };
}

function resolveMetalItem(key, emMap, ipMarkets, fx, rawSeries) {
  const meta = METAL_META[key];
  let livePrice = null;
  let todayPct = null;
  let emPrevClose = null;

  if (key === "intl_gold") {
    const em = emMap["122.XAU"];
    if (em && em.price !== null && fx) {
      livePrice = round2((em.price * fx) / OZ_TO_GRAM);
      todayPct = em.chgPct;
      emPrevClose =
        em.prevClose !== null ? round2((em.prevClose * fx) / OZ_TO_GRAM) : null;
    }
  } else if (key === "intl_silver") {
    const em = emMap["122.XAG"];
    if (em && em.price !== null && fx) {
      livePrice = round2((em.price * fx) / OZ_TO_GRAM);
      todayPct = em.chgPct;
      emPrevClose =
        em.prevClose !== null ? round2((em.prevClose * fx) / OZ_TO_GRAM) : null;
    }
  } else if (key === "sh_gold") {
    const em = emMap["118.AU9999"] || emMap["118.AUTD"] || emMap["113.aum"];
    if (em && em.price !== null) {
      livePrice = round2(em.price);
      todayPct = em.chgPct;
      emPrevClose = em.prevClose !== null ? round2(em.prevClose) : null;
    }
  } else if (key === "sh_silver") {
    const em = emMap["118.AGTD"] || emMap["113.agm"];
    if (em && em.price !== null) {
      livePrice = round2(normalizeShSilver(em.price));
      todayPct = em.chgPct;
      emPrevClose =
        em.prevClose !== null ? round2(normalizeShSilver(em.prevClose)) : null;
    }
  }

  // ip138 实时报价兜底
  const ip = ipMarkets[meta.ip138Key];
  if (livePrice === null && ip && ip.cnyPerGram !== null) {
    livePrice =
      key === "sh_silver"
        ? round2(normalizeShSilver(ip.cnyPerGram))
        : round2(ip.cnyPerGram);
  }

  // K 线最新收盘价兜底
  if (livePrice === null && rawSeries && rawSeries.length > 0) {
    livePrice = rawSeries[rawSeries.length - 1].value;
  }

  const trend = buildTrendSummary(rawSeries, livePrice);

  // 今日涨跌幅兜底计算
  if (todayPct === null && livePrice !== null) {
    const base = emPrevClose !== null ? emPrevClose : trend.prevClose;
    todayPct = calcDiffPct(livePrice, base);
  }

  return {
    key,
    title: meta.title,
    kind: meta.kind,
    price: livePrice,
    todayPct,
    avg30: trend.avg30,
    prevClose: emPrevClose !== null ? emPrevClose : trend.prevClose,
    trend,
  };
}

// ==================== 3. UI 组件构建 ====================

function buildHeader(theme, updateHM, compact) {
  return {
    type: "stack",
    direction: "row",
    alignItems: "center",
    children: [
      {
        type: "image",
        src: "sf-symbol:sparkles",
        width: compact ? 10 : 11,
        height: compact ? 10 : 11,
        color: theme.gold,
      },
      { type: "spacer", length: 4 },
      {
        type: "text",
        text: compact ? "贵金属" : "贵金属行情",
        font: { size: compact ? 11.5 : 12, weight: "semibold" },
        textColor: theme.title,
        lineLimit: 1,
      },
      { type: "spacer", length: 5 },
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        padding: [1, 4.5, 1, 4.5],
        borderRadius: 4,
        backgroundColor: theme.pillBg,
        children: [
          {
            type: "text",
            text: "元/克",
            font: { size: 8, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
        ],
      },
      { type: "spacer" },
      {
        type: "text",
        text: updateHM,
        font: { size: 9, weight: "medium" },
        textColor: theme.muted,
        lineLimit: 1,
      },
    ],
  };
}

function buildMetalCard(item, theme, isSelected) {
  const isGold = item.kind === "gold";
  const priceColor = isGold ? theme.gold : theme.silver;
  const dotColor = isGold ? theme.gold : theme.silverAccent;
  const cardBg = isGold ? theme.cardGoldBg : theme.cardSilverBg;
  const activeBorder = isGold
    ? theme.goldActiveBorder
    : theme.silverActiveBorder;

  const hasPct = item.todayPct !== null && Number.isFinite(item.todayPct);
  const badgeColor = !hasPct
    ? theme.muted
    : item.todayPct >= 0
      ? theme.up
      : theme.down;
  const badgeBg = !hasPct
    ? theme.pillBg
    : item.todayPct >= 0
      ? theme.upBg
      : theme.downBg;

  const subLabel =
    item.avg30 !== null
      ? "均 " + priceText(item.avg30)
      : item.prevClose !== null
        ? "昨 " + priceText(item.prevClose)
        : "";

  return {
    type: "stack",
    direction: "column",
    alignItems: "start",
    justifyContent: "start",
    flex: 1,
    padding: [5, 8, 5, 8],
    gap: 2,
    borderRadius: 11,
    backgroundColor: cardBg,
    borderWidth: isSelected ? 1 : 0.5,
    borderColor: isSelected ? activeBorder : theme.cardBorder,
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "image",
            src: "sf-symbol:circle.fill",
            width: 5,
            height: 5,
            color: dotColor,
          },
          { type: "spacer", length: 4 },
          {
            type: "text",
            text: item.title,
            font: { size: 10, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "stack",
            direction: "row",
            alignItems: "center",
            padding: [1, 4, 1, 4],
            borderRadius: 4,
            backgroundColor: badgeBg,
            children: [
              {
                type: "text",
                text: hasPct ? pctText(item.todayPct) : "--",
                font: { size: 8.2, weight: "semibold" },
                textColor: badgeColor,
                lineLimit: 1,
              },
            ],
          },
        ],
      },
      {
        type: "stack",
        direction: "row",
        alignItems: "end",
        children: [
          {
            type: "text",
            text: priceText(item.price),
            font: { size: 15, weight: "bold" },
            textColor: priceColor,
            minScale: 0.7,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: subLabel,
            font: { size: 8.4, weight: "medium" },
            textColor: theme.muted,
            minScale: 0.78,
            lineLimit: 1,
          },
        ],
      },
    ],
  };
}

function buildFourCardGrid(items, theme, selectedKey) {
  return {
    type: "stack",
    direction: "column",
    gap: 5,
    children: [
      {
        type: "stack",
        direction: "row",
        gap: 6,
        children: [
          buildMetalCard(
            items.intl_gold,
            theme,
            selectedKey === "intl_gold",
          ),
          buildMetalCard(
            items.intl_silver,
            theme,
            selectedKey === "intl_silver",
          ),
        ],
      },
      {
        type: "stack",
        direction: "row",
        gap: 6,
        children: [
          buildMetalCard(items.sh_gold, theme, selectedKey === "sh_gold"),
          buildMetalCard(items.sh_silver, theme, selectedKey === "sh_silver"),
        ],
      },
    ],
  };
}

function buildSingleTrendCard(item, theme) {
  const isGold = item.kind === "gold";
  const accentColor = isGold ? theme.gold : theme.silverAccent;
  const midColor = isGold ? theme.goldMid : theme.silverMid;
  const softColor = isGold ? theme.goldSoft : theme.silverSoft;
  const trend = item.trend;
  const series = trend && trend.series ? trend.series : [];
  const chartHeight = 72;

  if (series.length === 0) {
    return {
      type: "stack",
      direction: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: [14, 10, 14, 10],
      borderRadius: 13,
      backgroundColor: theme.cardBg,
      borderWidth: 0.5,
      borderColor: theme.cardBorder,
      children: [
        {
          type: "text",
          text: item.title + " · 30日走势暂不可用",
          font: { size: 10.5, weight: "medium" },
          textColor: theme.muted,
        },
      ],
    };
  }

  const min = trend.min;
  const max = trend.max;
  const avgVal = trend.avg30;
  const span = max - min;
  const minBarH = 7;
  const bars = [];

  for (let i = 0; i < series.length; i++) {
    const v = series[i].value;
    const ratio = span > 0 ? (v - min) / span : 0.5;
    const h = Math.max(
      minBarH,
      Math.round((minBarH + ratio * (chartHeight - minBarH)) * 10) / 10,
    );
    const isLast = i === series.length - 1;
    const isAboveAvg = avgVal !== null && v >= avgVal;
    const barColor = isLast ? accentColor : isAboveAvg ? midColor : softColor;

    bars.push({
      type: "stack",
      direction: "column",
      alignItems: "center",
      justifyContent: "end",
      flex: 1,
      height: chartHeight,
      children: [
        { type: "spacer" },
        {
          type: "stack",
          direction: "row",
          width: 5.5,
          height: h,
          borderRadius: 2.5,
          backgroundColor: barColor,
          children: [{ type: "spacer" }],
        },
      ],
    });
  }

  const startLabel = formatDateMD(series[0].date);
  const midLabel = formatDateMD(series[Math.floor(series.length / 2)].date);
  const endLabel = formatDateMD(series[series.length - 1].date) || "今日";

  const hasChg =
    trend.change30Pct !== null && Number.isFinite(trend.change30Pct);
  const chgColor = !hasChg
    ? theme.muted
    : trend.change30Pct >= 0
      ? theme.up
      : theme.down;
  const chgBg = !hasChg
    ? theme.pillBg
    : trend.change30Pct >= 0
      ? theme.upBg
      : theme.downBg;

  return {
    type: "stack",
    direction: "column",
    gap: 6,
    padding: [9, 10, 8, 10],
    borderRadius: 13,
    backgroundColor: theme.cardBg,
    borderWidth: 0.5,
    borderColor: theme.cardBorder,
    children: [
      // 走势标题行
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "image",
            src: "sf-symbol:chart.bar.fill",
            width: 10.5,
            height: 10.5,
            color: accentColor,
          },
          { type: "spacer", length: 5 },
          {
            type: "text",
            text: item.title + " · 近30日走势",
            font: { size: 11, weight: "semibold" },
            textColor: theme.title,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "stack",
            direction: "row",
            alignItems: "center",
            padding: [1, 5, 1, 5],
            borderRadius: 4,
            backgroundColor: chgBg,
            children: [
              {
                type: "text",
                text: "30日 " + pctText(trend.change30Pct),
                font: { size: 8.8, weight: "semibold" },
                textColor: chgColor,
                lineLimit: 1,
              },
            ],
          },
        ],
      },
      // 30日核心统计（最高 / 均价 / 最低）
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "text",
            text: "高 " + priceText(max),
            font: { size: 9.2, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: "均 " + priceText(avgVal),
            font: { size: 9.2, weight: "semibold" },
            textColor: accentColor,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: "低 " + priceText(min),
            font: { size: 9.2, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
        ],
      },
      // 30日柱状走势图
      {
        type: "stack",
        direction: "row",
        alignItems: "end",
        gap: 1.5,
        height: chartHeight,
        children: bars,
      },
      // 底部日期刻度
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "text",
            text: startLabel,
            font: { size: 8.5 },
            textColor: theme.muted,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: midLabel,
            font: { size: 8.5 },
            textColor: theme.muted,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: endLabel,
            font: { size: 8.5, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
        ],
      },
    ],
  };
}

function buildSmall(items, updateHM, theme) {
  const row = (item) => {
    const color = item.kind === "gold" ? theme.gold : theme.silver;
    return {
      type: "stack",
      direction: "row",
      alignItems: "center",
      padding: [3.5, 7, 3.5, 7],
      borderRadius: 7,
      backgroundColor: theme.cardBg,
      borderWidth: 0.5,
      borderColor: theme.cardBorder,
      children: [
        {
          type: "text",
          text: item.title,
          font: { size: 9.8, weight: "medium" },
          textColor: theme.sub,
          lineLimit: 1,
        },
        { type: "spacer" },
        {
          type: "text",
          text: priceText(item.price),
          font: { size: 11, weight: "bold" },
          textColor: color,
          minScale: 0.75,
          lineLimit: 1,
        },
      ],
    };
  };

  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "start",
      padding: [0, 4, 2, 4],
      gap: 4,
      refreshAfter: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      children: [
        buildHeader(theme, updateHM, true),
        row(items.intl_gold),
        row(items.intl_silver),
        row(items.sh_gold),
        row(items.sh_silver),
        { type: "spacer" },
      ],
    },
    theme,
  );
}

function buildMedium(items, updateHM, theme) {
  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "start",
      padding: [0, 4, 2, 4],
      gap: 5,
      refreshAfter: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      children: [
        buildHeader(theme, updateHM, false),
        buildFourCardGrid(items, theme, null),
        { type: "spacer" },
      ],
    },
    theme,
  );
}

function buildLarge(items, updateHM, theme, chartTarget) {
  const targetKey = METAL_META[chartTarget] ? chartTarget : "intl_gold";
  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "start",
      padding: [2, 5, 2, 5],
      gap: 7,
      refreshAfter: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      children: [
        buildHeader(theme, updateHM, false),
        buildFourCardGrid(items, theme, targetKey),
        buildSingleTrendCard(items[targetKey], theme),
        { type: "spacer" },
      ],
    },
    theme,
  );
}

function buildInline(items) {
  return {
    type: "widget",
    refreshAfter: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    children: [
      {
        type: "text",
        text:
          "国际金 " +
          priceText(items.intl_gold.price) +
          " | 沪金 " +
          priceText(items.sh_gold.price),
        font: { size: 12 },
      },
    ],
  };
}

function errorWidget(msg, theme) {
  return withRootBg(
    {
      type: "widget",
      padding: 12,
      children: [
        { type: "spacer" },
        {
          type: "image",
          src: "sf-symbol:exclamationmark.triangle.fill",
          width: 22,
          height: 22,
          color: theme.down,
        },
        { type: "spacer", length: 6 },
        {
          type: "text",
          text: "贵金属数据暂不可用",
          font: { size: 13, weight: "semibold" },
          textColor: theme.title,
        },
        {
          type: "text",
          text: msg || "请稍后刷新",
          font: { size: 11 },
          textColor: theme.sub,
        },
        { type: "spacer" },
      ],
      refreshAfter: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    },
    theme,
  );
}

export default async function (ctx) {
  const env = (ctx && ctx.env) || {};
  const style = String(env.WIDGET_STYLE || "glass").toLowerCase();
  const chartTarget = String(env.CHART_TARGET || "intl_gold").toLowerCase();
  const colorMode = String(env.COLOR_MODE || "intl").toLowerCase();
  const family = (ctx && ctx.widgetFamily) || "systemMedium";
  const theme = getTheme(style, colorMode);

  try {
    // 1. 并发获取实时行情与网页兜底
    const [emMap, ipData] = await Promise.all([
      fetchEastmoneyRealtime(ctx),
      fetchIp138Data(ctx),
    ]);

    const fx = await resolveFx(ctx, emMap, ipData.markets);

    // 2. 并发获取四品种近 30 日 K 线（多源自动容错）
    const [sIG, sIS, sSG, sSS] = await Promise.all([
      fetchMetalSeries30(ctx, "intl_gold", fx),
      fetchMetalSeries30(ctx, "intl_silver", fx),
      fetchMetalSeries30(ctx, "sh_gold", fx),
      fetchMetalSeries30(ctx, "sh_silver", fx),
    ]);

    const items = {
      intl_gold: resolveMetalItem("intl_gold", emMap, ipData.markets, fx, sIG),
      intl_silver: resolveMetalItem(
        "intl_silver",
        emMap,
        ipData.markets,
        fx,
        sIS,
      ),
      sh_gold: resolveMetalItem("sh_gold", emMap, ipData.markets, fx, sSG),
      sh_silver: resolveMetalItem("sh_silver", emMap, ipData.markets, fx, sSS),
    };

    console.log(
      "【贵金属】fx=" +
        fx +
        " | 30日条数: IG=" +
        sIG.length +
        " IS=" +
        sIS.length +
        " SG=" +
        sSG.length +
        " SS=" +
        sSS.length,
    );

    if (
      items.intl_gold.price === null &&
      items.intl_silver.price === null &&
      items.sh_gold.price === null &&
      items.sh_silver.price === null
    ) {
      return errorWidget("行情数据为空", theme);
    }

    const updateHM = ipData.update
      ? ipData.update.slice(11, 16)
      : formatNowHM();

    if (family === "systemSmall") return buildSmall(items, updateHM, theme);
    if (family === "accessoryInline") return buildInline(items);
    if (family === "systemLarge" || family === "systemExtraLarge") {
      return buildLarge(items, updateHM, theme, chartTarget);
    }

    return buildMedium(items, updateHM, theme);
  } catch (e) {
    console.log("【贵金属】异常: " + (e && e.message ? e.message : e));
    return errorWidget("网络或解析异常", theme);
  }
}
