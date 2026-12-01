// 贵金属行情看板（Egern 透明玻璃版 v3.2 比例修正版）
// - 锁定标题栏与各分区精确高度，解决标题栏过高、中号价格偏小、大号走势重叠问题
// - 保留：最高 / 最低 / 均价 / 当日黄色高亮标记
// - 资源克制：默认 60 分钟刷新（周末休市自动延长至 4 小时）+ 按需回退 + K 线 6 小时缓存

const PAGE_URL = "https://www.ip138.com/gold/";
const EM_UT = "fa5fd1943c7b386f172d6893dbfba10b";
const OZ_TO_GRAM = 31.1034768;
const KLINE_CACHE_TTL_MS = 6 * 3600 * 1000;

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
      sub: { light: "#52525B", dark: "#EBEBF5CC" },
      muted: { light: "#8E8E93", dark: "#EBEBF575" },
      gold: { light: "#A87300", dark: "#FFD60A" },
      todayYellow: { light: "#C98A00", dark: "#FFD60A" },
      goldSoft: {
        light: "rgba(184, 134, 11, 0.26)",
        dark: "rgba(255, 214, 10, 0.24)",
      },
      goldMid: {
        light: "rgba(184, 134, 11, 0.62)",
        dark: "rgba(255, 214, 10, 0.64)",
      },
      goldActiveBorder: {
        light: "rgba(168, 115, 0, 0.58)",
        dark: "rgba(255, 214, 10, 0.65)",
      },
      silver: { light: "#334155", dark: "#E2E8F0" },
      silverAccent: { light: "#0284C7", dark: "#7DD3FC" },
      silverSoft: {
        light: "rgba(2, 132, 199, 0.24)",
        dark: "rgba(125, 211, 252, 0.24)",
      },
      silverMid: {
        light: "rgba(2, 132, 199, 0.60)",
        dark: "rgba(125, 211, 252, 0.64)",
      },
      silverActiveBorder: {
        light: "rgba(2, 132, 199, 0.58)",
        dark: "rgba(125, 211, 252, 0.65)",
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
      statBg: {
        light: "rgba(0, 0, 0, 0.05)",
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
    sub: "#E2E8F0",
    muted: "#94A3B8",
    gold: "#FFD60A",
    todayYellow: "#FFD60A",
    goldSoft: "rgba(255, 214, 10, 0.24)",
    goldMid: "rgba(255, 214, 10, 0.64)",
    goldActiveBorder: "rgba(255, 214, 10, 0.65)",
    silver: "#F1F5F9",
    silverAccent: "#7DD3FC",
    silverSoft: "rgba(125, 211, 252, 0.24)",
    silverMid: "rgba(125, 211, 252, 0.64)",
    silverActiveBorder: "rgba(125, 211, 252, 0.65)",
    cardGoldBg: "rgba(255, 214, 10, 0.08)",
    cardSilverBg: "rgba(125, 211, 252, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.06)",
    statBg: "rgba(255, 255, 255, 0.06)",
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

function compactAvgText(v) {
  if (v === null || !Number.isFinite(v)) return "";
  if (v >= 100) return "均" + Math.round(v);
  return "均" + round2(v).toFixed(1);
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
  return v > 200 ? v / 1000 : v;
}

function getBjtParts() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return {
    dateStr: d.toISOString().slice(0, 10),
    day: d.getUTCDay(),
    hour: d.getUTCHours(),
  };
}

function isMarketClosedWeekend() {
  const { day, hour } = getBjtParts();
  if (day === 0) return true;
  if (day === 6 && hour >= 6) return true;
  if (day === 1 && hour < 6) return true;
  return false;
}

function nextRefreshISO(refreshMin) {
  const baseMin = Math.max(15, Math.min(360, refreshMin || 60));
  const finalMin = isMarketClosedWeekend() ? Math.max(baseMin, 240) : baseMin;
  return new Date(Date.now() + finalMin * 60 * 1000).toISOString();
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

// ==================== 本地轻量缓存 ====================

function cacheRead(ctx, key) {
  try {
    const st = ctx && ctx.storage;
    if (!st) return null;
    if (typeof st.getJSON === "function") return st.getJSON(key);
    if (typeof st.get === "function") {
      const raw = st.get(key);
      return typeof raw === "string" ? JSON.parse(raw) : raw || null;
    }
  } catch (e) {}
  return null;
}

function cacheWrite(ctx, key, val) {
  try {
    const st = ctx && ctx.storage;
    if (!st) return;
    if (typeof st.setJSON === "function") {
      st.setJSON(key, val);
    } else if (typeof st.set === "function") {
      st.set(key, JSON.stringify(val));
    }
  } catch (e) {}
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
  } catch (e) {}
  return "";
}

async function httpGetText(ctx, url, referer, timeoutMs) {
  const headers = { "User-Agent": UA_MOBILE };
  if (referer) headers.Referer = referer;
  const resp = await ctx.http.get(url, {
    timeout: timeoutMs || 5000,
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
    const t = await httpGetText(ctx, url, "https://quote.eastmoney.com/", 4500);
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
    console.log("【贵金属】东财实时接口失败");
  }
  return map;
}

async function fetchIp138Data(ctx) {
  try {
    const html = await httpGetText(
      ctx,
      PAGE_URL,
      "https://www.ip138.com/",
      5000,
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
    return { markets: {}, update: "" };
  }
}

async function fetchFallbackFx(ctx) {
  try {
    const t = await httpGetText(
      ctx,
      "https://hq.sinajs.cn/list=fx_susdcnh",
      "https://finance.sina.com.cn/",
      4000,
    );
    const m = t.match(/"([^"]+)"/);
    if (m && m[1]) {
      const p = m[1].split(",");
      const v = toNum(p[1]) || toNum(p[8]);
      if (v !== null && v > 5 && v < 10) return v;
    }
  } catch (e) {}

  try {
    const t = await httpGetText(
      ctx,
      "https://query1.finance.yahoo.com/v8/finance/chart/CNY=X?range=5d&interval=1d",
      "https://finance.yahoo.com/",
      4500,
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

function getEmFx(emMap) {
  const emFx = emMap["133.USDCNH"] ? emMap["133.USDCNH"].price : null;
  if (emFx === null) return null;
  const val = emFx > 100 ? emFx / 10000 : emFx;
  return val > 5 && val < 10 ? val : null;
}

function hasCompleteEmRealtime(emMap) {
  const fx = getEmFx(emMap);
  const ig = emMap["122.XAU"] && emMap["122.XAU"].price !== null;
  const is = emMap["122.XAG"] && emMap["122.XAG"].price !== null;
  const sg =
    (emMap["118.AU9999"] && emMap["118.AU9999"].price !== null) ||
    (emMap["118.AUTD"] && emMap["118.AUTD"].price !== null) ||
    (emMap["113.aum"] && emMap["113.aum"].price !== null);
  const ss =
    (emMap["118.AGTD"] && emMap["118.AGTD"].price !== null) ||
    (emMap["113.agm"] && emMap["113.agm"].price !== null);
  return !!(fx && ig && is && sg && ss);
}

async function resolveFx(ctx, emMap, ipMarkets) {
  const emFx = getEmFx(emMap);
  if (emFx !== null) return emFx;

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
  return await fetchFallbackFx(ctx);
}

// ==================== 2. 近 30 日 K 线（缓存 + 多源容错） ====================

async function fetchEmKline(ctx, secid) {
  try {
    const url =
      "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" +
      secid +
      "&ut=" +
      EM_UT +
      "&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56&klt=101&fqt=0&lmt=32&end=20500101";
    const t = await httpGetText(ctx, url, "https://quote.eastmoney.com/", 4500);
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
      4500,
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
    const t = await httpGetText(ctx, url, "https://finance.yahoo.com/", 4500);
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

async function fetchMetalSeries30(ctx, key, fx, skipEm) {
  const { dateStr } = getBjtParts();
  const cacheKey = "pm_kline_v3_" + key;
  const cached = cacheRead(ctx, cacheKey);
  if (
    cached &&
    cached.date === dateStr &&
    Date.now() - cached.ts < KLINE_CACHE_TTL_MS &&
    Array.isArray(cached.series) &&
    cached.series.length >= 5
  ) {
    return cached.series;
  }

  const toCnyGramFromUsdOz = (v) =>
    fx && fx > 0 ? (v * fx) / OZ_TO_GRAM : null;
  const identity = (v) => v;
  let result = [];

  if (key === "intl_gold") {
    let raw = skipEm ? [] : await fetchEmKline(ctx, "122.XAU");
    if (!skipEm && raw.length < 5) raw = await fetchEmKline(ctx, "101.GC00Y");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "GC", true);
    if (raw.length < 5) raw = await fetchYahooKline(ctx, "GC=F");
    result = convertAndTrimSeries(raw, toCnyGramFromUsdOz);
  } else if (key === "intl_silver") {
    let raw = skipEm ? [] : await fetchEmKline(ctx, "122.XAG");
    if (!skipEm && raw.length < 5) raw = await fetchEmKline(ctx, "101.SI00Y");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "SI", true);
    if (raw.length < 5) raw = await fetchYahooKline(ctx, "SI=F");
    result = convertAndTrimSeries(raw, toCnyGramFromUsdOz);
  } else if (key === "sh_gold") {
    let raw = skipEm ? [] : await fetchEmKline(ctx, "118.AU9999");
    if (!skipEm && raw.length < 5) raw = await fetchEmKline(ctx, "118.AUTD");
    if (!skipEm && raw.length < 5) raw = await fetchEmKline(ctx, "113.aum");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "AU0", false);
    result = convertAndTrimSeries(raw, identity);
  } else {
    let raw = skipEm ? [] : await fetchEmKline(ctx, "118.AGTD");
    if (!skipEm && raw.length < 5) raw = await fetchEmKline(ctx, "113.agm");
    if (raw.length < 5) raw = await fetchSinaKline(ctx, "AG0", false);
    result = convertAndTrimSeries(raw, normalizeShSilver);
  }

  if (result.length >= 5) {
    cacheWrite(ctx, cacheKey, {
      ts: Date.now(),
      date: dateStr,
      series: result,
    });
  }
  return result;
}

function buildTrendSummary(rawSeries, livePrice) {
  if (!rawSeries || rawSeries.length === 0) {
    return {
      series: [],
      min: null,
      max: null,
      minIdx: -1,
      maxIdx: -1,
      minDate: "",
      maxDate: "",
      avg30: null,
      change30Pct: null,
      prevClose: null,
    };
  }
  const series = rawSeries.map((x) => ({ date: x.date, value: x.value }));
  const { dateStr } = getBjtParts();
  const weekend = isMarketClosedWeekend();

  if (livePrice !== null) {
    const liveVal = round2(livePrice);
    const last = series[series.length - 1];
    if (last.date === dateStr) {
      last.value = liveVal;
    } else if (!weekend && Math.abs(liveVal - last.value) > 0.001) {
      series.push({ date: dateStr, value: liveVal });
      if (series.length > 30) series.shift();
    }
  }

  let min = series[0].value;
  let max = series[0].value;
  let minIdx = 0;
  let maxIdx = 0;
  const vals = [];

  for (let i = 0; i < series.length; i++) {
    const v = series[i].value;
    if (v <= min) {
      min = v;
      minIdx = i;
    }
    if (v >= max) {
      max = v;
      maxIdx = i;
    }
    vals.push(v);
  }

  const a = avg(vals);
  const prevClose =
    series.length >= 2 ? series[series.length - 2].value : null;

  return {
    series,
    min: round2(min),
    max: round2(max),
    minIdx,
    maxIdx,
    minDate: formatDateMD(series[minIdx].date),
    maxDate: formatDateMD(series[maxIdx].date),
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

  const ip = ipMarkets[meta.ip138Key];
  if (livePrice === null && ip && ip.cnyPerGram !== null) {
    livePrice =
      key === "sh_silver"
        ? round2(normalizeShSilver(ip.cnyPerGram))
        : round2(ip.cnyPerGram);
  }

  if (livePrice === null && rawSeries && rawSeries.length > 0) {
    livePrice = rawSeries[rawSeries.length - 1].value;
  }

  const trend = buildTrendSummary(rawSeries, livePrice);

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
    trend,
  };
}

// ==================== 3. UI 组件构建 ====================

function buildHeader(theme, updateHM, compact) {
  const rightChildren = compact
    ? [
        {
          type: "text",
          text: updateHM,
          font: { size: 9.5, weight: "medium" },
          textColor: theme.muted,
          lineLimit: 1,
        },
      ]
    : [
        {
          type: "text",
          text: "元/克",
          font: { size: 11, weight: "bold" },
          textColor: theme.sub,
          lineLimit: 1,
        },
        {
          type: "text",
          text: " · " + updateHM,
          font: { size: 10, weight: "medium" },
          textColor: theme.muted,
          lineLimit: 1,
        },
      ];

  return {
    type: "stack",
    direction: "row",
    alignItems: "center",
    height: compact ? 18 : 20,
    children: [
      {
        type: "image",
        src: "sf-symbol:sparkles",
        width: compact ? 12 : 13,
        height: compact ? 12 : 13,
        color: theme.gold,
      },
      { type: "spacer", length: 5 },
      {
        type: "text",
        text: compact ? "贵金属" : "贵金属行情",
        font: { size: compact ? 13 : 14.5, weight: "bold" },
        textColor: theme.title,
        lineLimit: 1,
      },
      { type: "spacer" },
      ...rightChildren,
    ],
  };
}

// 中号卡片：锁定 52pt 高度，实时单价放大至 22pt 粗体，上下行间距清晰
function buildMediumCard(item, theme) {
  const isGold = item.kind === "gold";
  const priceColor = isGold ? theme.gold : theme.silver;
  const dotColor = isGold ? theme.gold : theme.silverAccent;
  const cardBg = isGold ? theme.cardGoldBg : theme.cardSilverBg;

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

  return {
    type: "stack",
    direction: "column",
    alignItems: "start",
    justifyContent: "center",
    flex: 1,
    height: 58,
    padding: [5, 9, 5, 9],
    gap: 2,
    borderRadius: 12,
    backgroundColor: cardBg,
    borderWidth: 0.5,
    borderColor: theme.cardBorder,
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        height: 15,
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
            font: { size: 11, weight: "semibold" },
            textColor: theme.sub,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "stack",
            direction: "row",
            alignItems: "center",
            padding: [1, 5, 1, 5],
            borderRadius: 4,
            backgroundColor: badgeBg,
            children: [
              {
                type: "text",
                text: hasPct ? pctText(item.todayPct) : "--",
                font: { size: 9.5, weight: "semibold" },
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
        height: 25,
        children: [
          {
            type: "text",
            text: priceText(item.price),
            font: { size: 22, weight: "bold" },
            textColor: priceColor,
            minScale: 0.78,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: compactAvgText(item.avg30),
            font: { size: 9.5, weight: "medium" },
            textColor: theme.muted,
            minScale: 0.85,
            lineLimit: 1,
          },
        ],
      },
    ],
  };
}

// 大号顶部紧凑卡片：锁定 43pt 高度，为底部走势图留出充足空间
function buildCompactCard(item, theme, isSelected) {
  const isGold = item.kind === "gold";
  const priceColor = isGold ? theme.gold : theme.silver;
  const dotColor = isGold ? theme.gold : theme.silverAccent;
  const cardBg = isGold ? theme.cardGoldBg : theme.cardSilverBg;
  const activeBorder = isGold
    ? theme.goldActiveBorder
    : theme.silverActiveBorder;

  const hasPct = item.todayPct !== null && Number.isFinite(item.todayPct);
  const pctColor = !hasPct
    ? theme.muted
    : item.todayPct >= 0
      ? theme.up
      : theme.down;

  return {
    type: "stack",
    direction: "column",
    alignItems: "start",
    justifyContent: "center",
    flex: 1,
    height: 43,
    padding: [4, 8, 4, 8],
    gap: 1,
    borderRadius: 10,
    backgroundColor: cardBg,
    borderWidth: isSelected ? 1 : 0.5,
    borderColor: isSelected ? activeBorder : theme.cardBorder,
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        height: 13,
        children: [
          {
            type: "image",
            src: "sf-symbol:circle.fill",
            width: 4,
            height: 4,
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
            type: "text",
            text: hasPct ? pctText(item.todayPct) : "--",
            font: { size: 8.5, weight: "semibold" },
            textColor: pctColor,
            lineLimit: 1,
          },
        ],
      },
      {
        type: "stack",
        direction: "row",
        alignItems: "end",
        height: 20,
        children: [
          {
            type: "text",
            text: priceText(item.price),
            font: { size: 15.5, weight: "bold" },
            textColor: priceColor,
            minScale: 0.78,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: compactAvgText(item.avg30),
            font: { size: 8.5, weight: "medium" },
            textColor: theme.muted,
            lineLimit: 1,
          },
        ],
      },
    ],
  };
}

function buildStatTile(label, subLabel, valueText, valueColor, theme) {
  return {
    type: "stack",
    direction: "column",
    alignItems: "start",
    justifyContent: "center",
    flex: 1,
    height: 36,
    padding: [4, 7, 4, 7],
    gap: 1,
    borderRadius: 8,
    backgroundColor: theme.statBg,
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        height: 11,
        children: [
          {
            type: "text",
            text: label,
            font: { size: 8.5, weight: "medium" },
            textColor: theme.muted,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: subLabel || "",
            font: { size: 8, weight: "medium" },
            textColor: theme.muted,
            lineLimit: 1,
          },
        ],
      },
      {
        type: "text",
        text: valueText,
        font: { size: 11.5, weight: "bold" },
        textColor: valueColor,
        minScale: 0.8,
        lineLimit: 1,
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
  const chartHeight = 118;

  if (series.length === 0) {
    return {
      type: "stack",
      direction: "column",
      alignItems: "center",
      justifyContent: "center",
      height: 196,
      padding: [16, 10, 16, 10],
      borderRadius: 13,
      backgroundColor: theme.cardBg,
      borderWidth: 0.5,
      borderColor: theme.cardBorder,
      children: [
        {
          type: "text",
          text: item.title + " · 30日走势暂不可用",
          font: { size: 11, weight: "medium" },
          textColor: theme.muted,
        },
      ],
    };
  }

  const min = trend.min;
  const max = trend.max;
  const avgVal = trend.avg30;
  const span = max - min;
  const minBarH = 10;
  const maxBarH = chartHeight - 10;
  const bars = [];

  for (let i = 0; i < series.length; i++) {
    const v = series[i].value;
    const ratio = span > 0 ? (v - min) / span : 0.5;
    const h = Math.max(
      minBarH,
      Math.round(minBarH + ratio * (maxBarH - minBarH)),
    );
    const isLast = i === series.length - 1;
    const isMax = i === trend.maxIdx;
    const isMin = i === trend.minIdx;
    const isAboveAvg = avgVal !== null && v >= avgVal;

    // 保留：当日柱体黄色高亮，极值圆点标记最高/最低/当日
    const barColor = isLast
      ? theme.todayYellow
      : isAboveAvg
        ? midColor
        : softColor;

    const colChildren = [{ type: "spacer" }];
    if (isLast || isMax || isMin) {
      const dotColor = isLast
        ? theme.todayYellow
        : isMax
          ? theme.up
          : theme.down;
      colChildren.push({
        type: "image",
        src: "sf-symbol:circle.fill",
        width: 4,
        height: 4,
        color: dotColor,
      });
      colChildren.push({ type: "spacer", length: 2 });
    }

    colChildren.push({
      type: "stack",
      direction: "row",
      width: 5,
      height: h,
      borderRadius: 2,
      backgroundColor: barColor,
      children: [{ type: "spacer" }],
    });

    bars.push({
      type: "stack",
      direction: "column",
      alignItems: "center",
      justifyContent: "end",
      flex: 1,
      height: chartHeight,
      children: colChildren,
    });
  }

  const startLabel = formatDateMD(series[0].date);
  const midLabel = formatDateMD(series[Math.floor(series.length / 2)].date);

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
      // 走势标题行（锁定 18pt 高度，杜绝与下方统计栏重叠）
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        height: 18,
        children: [
          {
            type: "image",
            src: "sf-symbol:chart.bar.fill",
            width: 11,
            height: 11,
            color: accentColor,
          },
          { type: "spacer", length: 5 },
          {
            type: "text",
            text: item.title + " · 近30日走势",
            font: { size: 11.5, weight: "semibold" },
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
                font: { size: 9, weight: "semibold" },
                textColor: chgColor,
                lineLimit: 1,
              },
            ],
          },
        ],
      },
      // 最高 / 均价 / 最低 独立标记栏（锁定 36pt 高度）
      {
        type: "stack",
        direction: "row",
        gap: 5,
        height: 36,
        children: [
          buildStatTile("最高", trend.maxDate, priceText(max), theme.up, theme),
          buildStatTile("均价", "30日", priceText(avgVal), theme.title, theme),
          buildStatTile("最低", trend.minDate, priceText(min), theme.down, theme),
        ],
      },
      // 30日大尺寸柱状走势（锁定 100pt 高度）
      {
        type: "stack",
        direction: "row",
        alignItems: "end",
        gap: 2,
        height: chartHeight,
        children: bars,
      },
      // 底部日期轴 + 当日黄色图例（锁定 14pt 高度）
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        height: 14,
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
            type: "stack",
            direction: "row",
            alignItems: "center",
            gap: 3,
            children: [
              {
                type: "image",
                src: "sf-symbol:circle.fill",
                width: 5,
                height: 5,
                color: theme.todayYellow,
              },
              {
                type: "text",
                text: "当日 " + priceText(item.price),
                font: { size: 8.5, weight: "semibold" },
                textColor: theme.todayYellow,
                lineLimit: 1,
              },
            ],
          },
        ],
      },
    ],
  };
}

function buildSmall(items, updateHM, theme, refreshMin) {
  const row = (item) => {
    const color = item.kind === "gold" ? theme.gold : theme.silver;
    return {
      type: "stack",
      direction: "row",
      alignItems: "center",
      height: 24,
      padding: [3, 7, 3, 7],
      borderRadius: 7,
      backgroundColor: theme.cardBg,
      borderWidth: 0.5,
      borderColor: theme.cardBorder,
      children: [
        {
          type: "text",
          text: item.title,
          font: { size: 10, weight: "medium" },
          textColor: theme.sub,
          lineLimit: 1,
        },
        { type: "spacer" },
        {
          type: "text",
          text: priceText(item.price),
          font: { size: 12, weight: "bold" },
          textColor: color,
          minScale: 0.78,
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
      padding: [0, 3, 0, 3],
      gap: 4,
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        buildHeader(theme, updateHM, true),
        row(items.intl_gold),
        row(items.intl_silver),
        row(items.sh_gold),
        row(items.sh_silver),
      ],
    },
    theme,
  );
}

function buildMedium(items, updateHM, theme, refreshMin) {
  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "center",
      padding: [4, 2, 0, 2],
      gap: 6,
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        buildHeader(theme, updateHM, false),
        {
          type: "stack",
          direction: "column",
          gap: 6,
          children: [
            {
              type: "stack",
              direction: "row",
              gap: 6,
              height: 58,
              children: [
                buildMediumCard(items.intl_gold, theme),
                buildMediumCard(items.intl_silver, theme),
              ],
            },
            {
              type: "stack",
              direction: "row",
              gap: 6,
              height: 58,
              children: [
                buildMediumCard(items.sh_gold, theme),
                buildMediumCard(items.sh_silver, theme),
              ],
            },
          ],
        },
      ],
    },
    theme,
  );
}

function buildLarge(items, updateHM, theme, chartTarget, refreshMin) {
  const targetKey = METAL_META[chartTarget] ? chartTarget : "intl_gold";
  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "center",
      padding: [4, 2, 0, 2],
      gap: 6,
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        buildHeader(theme, updateHM, false),
        {
          type: "stack",
          direction: "column",
          gap: 5,
          children: [
            {
              type: "stack",
              direction: "row",
              gap: 6,
              height: 43,
              children: [
                buildCompactCard(
                  items.intl_gold,
                  theme,
                  targetKey === "intl_gold",
                ),
                buildCompactCard(
                  items.intl_silver,
                  theme,
                  targetKey === "intl_silver",
                ),
              ],
            },
            {
              type: "stack",
              direction: "row",
              gap: 6,
              height: 43,
              children: [
                buildCompactCard(
                  items.sh_gold,
                  theme,
                  targetKey === "sh_gold",
                ),
                buildCompactCard(
                  items.sh_silver,
                  theme,
                  targetKey === "sh_silver",
                ),
              ],
            },
          ],
        },
        buildSingleTrendCard(items[targetKey], theme),
      ],
    },
    theme,
  );
}

function buildInline(items, refreshMin) {
  return {
    type: "widget",
    refreshAfter: nextRefreshISO(refreshMin),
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
      direction: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: 12,
      gap: 6,
      children: [
        {
          type: "image",
          src: "sf-symbol:exclamationmark.triangle.fill",
          width: 22,
          height: 22,
          color: theme.down,
        },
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
          lineLimit: 2,
        },
      ],
      refreshAfter: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    },
    theme,
  );
}

export default async function (ctx) {
  const env = (ctx && ctx.env) || {};
  const style = String(env.WIDGET_STYLE || "glass").toLowerCase();
  const chartTarget = String(env.CHART_TARGET || "intl_gold").toLowerCase();
  const colorMode = String(env.COLOR_MODE || "intl").toLowerCase();
  const refreshMin = toNum(env.REFRESH_MIN) || 60;
  const family = (ctx && ctx.widgetFamily) || "systemMedium";
  const theme = getTheme(style, colorMode);

  try {
    const emMap = await fetchEastmoneyRealtime(ctx);
    const skipEmKline = Object.keys(emMap).length === 0;
    let ipData = { markets: {}, update: "" };
    if (!hasCompleteEmRealtime(emMap)) {
      ipData = await fetchIp138Data(ctx);
    }

    const fx = await resolveFx(ctx, emMap, ipData.markets);

    const needKline =
      family !== "systemSmall" && family !== "accessoryInline";
    let sIG = [];
    let sIS = [];
    let sSG = [];
    let sSS = [];

    if (needKline) {
      [sIG, sIS, sSG, sSS] = await Promise.all([
        fetchMetalSeries30(ctx, "intl_gold", fx, skipEmKline),
        fetchMetalSeries30(ctx, "intl_silver", fx, skipEmKline),
        fetchMetalSeries30(ctx, "sh_gold", fx, skipEmKline),
        fetchMetalSeries30(ctx, "sh_silver", fx, skipEmKline),
      ]);
    }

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

    if (family === "systemSmall") {
      return buildSmall(items, updateHM, theme, refreshMin);
    }
    if (family === "accessoryInline") {
      return buildInline(items, refreshMin);
    }
    if (family === "systemLarge" || family === "systemExtraLarge") {
      return buildLarge(items, updateHM, theme, chartTarget, refreshMin);
    }

    return buildMedium(items, updateHM, theme, refreshMin);
  } catch (e) {
    const errMsg = e && e.message ? e.message : String(e);
    console.log("【贵金属】异常: " + errMsg);
    return errorWidget(errMsg, theme);
  }
}
