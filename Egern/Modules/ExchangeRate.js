// 汇率行情看板（Egern 透明玻璃版 · 精简全尺寸）
// - 支持尺寸：小号（紧凑单列）/ 中号（3×2磁贴）/ 大号（全宽单列卡片）/ 锁屏组件
// - 实时数据：优先新浪外汇实时行情，异常自动回退 open.er-api / exchangerate-api
// - 样式参数：WIDGET_STYLE (glass 透明 / classic 经典)、FX_TYPE (cny 在岸 / cnh 离岸)、REFRESH_MIN

const UA_MOBILE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

function getTheme(style) {
  const isGlass = style !== "classic";

  if (isGlass) {
    return {
      isGlass: true,
      title: { light: "#1C1C1E", dark: "#FFFFFF" },
      sub: { light: "#52525B", dark: "#EBEBF5CC" },
      muted: { light: "#8E8E93", dark: "#EBEBF575" },
      accent: { light: "#C26A00", dark: "#FF9F0A" },
      primaryVal: { light: "#A87300", dark: "#FFD60A" },
      valText: { light: "#1E293B", dark: "#F1F5F9" },
      error: { light: "#D93025", dark: "#FF453A" },
      cardHighlightBg: {
        light: "rgba(217, 155, 0, 0.08)",
        dark: "rgba(255, 214, 10, 0.09)",
      },
      cardBg: {
        light: "rgba(120, 120, 128, 0.08)",
        dark: "rgba(255, 255, 255, 0.07)",
      },
      cardBorder: {
        light: "rgba(0, 0, 0, 0.07)",
        dark: "rgba(255, 255, 255, 0.13)",
      },
    };
  }

  return {
    isGlass: false,
    title: "#FFFFFF",
    sub: "#E2E8F0",
    muted: "#94A3B8",
    accent: "#FF9F0A",
    primaryVal: "#FFD60A",
    valText: "#F1F5F9",
    error: "#FF453A",
    cardHighlightBg: "rgba(255, 214, 10, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.06)",
    cardBorder: "rgba(255, 255, 255, 0.10)",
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

function priceText(v) {
  return v === null || !Number.isFinite(v) ? "--" : "¥" + round2(v).toFixed(2);
}

function plainRateText(v) {
  return v === null || !Number.isFinite(v) ? "--" : round2(v).toFixed(2);
}

function isMarketClosedWeekend() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const day = d.getUTCDay();
  const hour = d.getUTCHours();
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

// ==================== 1. 新浪实时外汇（主数据源） ====================

function parseSinaFxPrice(rawStr) {
  if (!rawStr) return null;
  const p = rawStr.split(",");
  const price = toNum(p[1]) || toNum(p[8]);
  return price !== null && price > 0 ? price : null;
}

async function fetchSinaFxMap(ctx) {
  const out = {};
  try {
    const codes = [
      "fx_susdcny",
      "fx_susdcnh",
      "fx_seurcny",
      "fx_sgbpcny",
      "fx_shkdcny",
      "fx_sjpycny",
      "fx_skrwcny",
    ];
    const url = "https://hq.sinajs.cn/list=" + codes.join(",");
    const text = await httpGetText(
      ctx,
      url,
      "https://finance.sina.com.cn/",
      4500,
    );
    const re = /hq_str_(fx_s[a-z]+)="([^"]+)"/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      const price = parseSinaFxPrice(m[2]);
      if (price !== null) out[m[1]] = price;
    }
  } catch (e) {
    console.log("【汇率】新浪外汇请求失败");
  }
  return out;
}

// ==================== 2. 备用外汇（open.er-api / exchangerate-api） ====================

async function fetchBackupRates(ctx) {
  const urls = [
    "https://open.er-api.com/v6/latest/USD",
    "https://api.exchangerate-api.com/v4/latest/USD",
  ];
  for (let i = 0; i < urls.length; i++) {
    try {
      const t = await httpGetText(ctx, urls[i], "", 4500);
      const j = JSON.parse(t);
      const r = j && j.rates ? j.rates : null;
      if (r && toNum(r.CNY) > 0) {
        const cny = toNum(r.CNY);
        return {
          USD: cny,
          EUR: toNum(r.EUR) > 0 ? cny / toNum(r.EUR) : null,
          GBP: toNum(r.GBP) > 0 ? cny / toNum(r.GBP) : null,
          HKD: toNum(r.HKD) > 0 ? cny / toNum(r.HKD) : null,
          JPY: toNum(r.JPY) > 0 ? (cny / toNum(r.JPY)) * 100 : null,
          KRW: toNum(r.KRW) > 0 ? (cny / toNum(r.KRW)) * 1000 : null,
        };
      }
    } catch (e) {}
  }
  return null;
}

function validRange(code, val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return false;
  if (code === "USD") return val > 5.0 && val < 10.0;
  if (code === "EUR") return val > 5.5 && val < 12.0;
  if (code === "GBP") return val > 6.5 && val < 14.0;
  if (code === "HKD") return val > 0.6 && val < 1.5;
  if (code === "JPY") return val > 2.0 && val < 10.0;
  if (code === "KRW") return val > 2.0 && val < 10.0;
  return val > 0;
}

async function resolveAllRates(ctx, fxType) {
  const sina = await fetchSinaFxMap(ctx);
  const useCnh = fxType === "cnh";

  const sUsdCny = sina.fx_susdcny !== undefined ? sina.fx_susdcny : null;
  const sUsdCnh = sina.fx_susdcnh !== undefined ? sina.fx_susdcnh : null;

  let cnhRatio = 1;
  if (useCnh && validRange("USD", sUsdCnh) && validRange("USD", sUsdCny)) {
    cnhRatio = sUsdCnh / sUsdCny;
  }

  const normalize = (raw, scaleThreshold, multiplier, applyRatio) => {
    if (raw === null || raw === undefined) return null;
    const base = raw < scaleThreshold ? raw * multiplier : raw;
    return applyRatio ? base * cnhRatio : base;
  };

  const rawMap = {
    USD:
      useCnh && validRange("USD", sUsdCnh)
        ? sUsdCnh
        : normalize(sUsdCny, 0, 1, false),
    EUR: normalize(sina.fx_seurcny, 0, 1, useCnh),
    GBP: normalize(sina.fx_sgbpcny, 0, 1, useCnh),
    HKD: normalize(sina.fx_shkdcny, 0, 1, useCnh),
    JPY: normalize(sina.fx_sjpycny, 0.5, 100, useCnh),
    KRW: normalize(sina.fx_skrwcny, 0.05, 1000, useCnh),
  };

  const needBackup = Object.keys(rawMap).some((k) => !validRange(k, rawMap[k]));
  if (needBackup) {
    const backup = await fetchBackupRates(ctx);
    if (backup) {
      const backupScale =
        useCnh && validRange("USD", sUsdCnh) && backup.USD > 0
          ? sUsdCnh / backup.USD
          : 1;
      for (const k of Object.keys(rawMap)) {
        if (!validRange(k, rawMap[k]) && backup[k] !== null) {
          const val = backup[k] * backupScale;
          if (validRange(k, val)) rawMap[k] = val;
        }
      }
    }
  }

  return [
    {
      code: "USD",
      label: "🇺🇸 USD",
      cnName: "美元",
      isPrimary: true,
      price: validRange("USD", rawMap.USD) ? rawMap.USD : null,
    },
    {
      code: "EUR",
      label: "🇪🇺 EUR",
      cnName: "欧元",
      isPrimary: false,
      price: validRange("EUR", rawMap.EUR) ? rawMap.EUR : null,
    },
    {
      code: "GBP",
      label: "🇬🇧 GBP",
      cnName: "英镑",
      isPrimary: false,
      price: validRange("GBP", rawMap.GBP) ? rawMap.GBP : null,
    },
    {
      code: "HKD",
      label: "🇭🇰 HKD",
      cnName: "港币",
      isPrimary: false,
      price: validRange("HKD", rawMap.HKD) ? rawMap.HKD : null,
    },
    {
      code: "JPY",
      label: "🇯🇵 100JPY",
      cnName: "100日元",
      isPrimary: false,
      price: validRange("JPY", rawMap.JPY) ? rawMap.JPY : null,
    },
    {
      code: "KRW",
      label: "🇰🇷 1000KRW",
      cnName: "1000韩元",
      isPrimary: false,
      price: validRange("KRW", rawMap.KRW) ? rawMap.KRW : null,
    },
  ];
}

// ==================== 3. 多尺寸 UI 构建 ====================

function buildHeader(theme, unitLabel, updateHM, compact) {
  return {
    type: "stack",
    direction: "row",
    alignItems: "center",
    height: compact ? 16 : 20,
    children: [
      {
        type: "image",
        src: "sf-symbol:banknote.fill",
        width: compact ? 11 : 14,
        height: compact ? 11 : 14,
        color: theme.accent,
      },
      { type: "spacer", length: compact ? 4 : 5 },
      {
        type: "text",
        text: compact ? "汇率" : "汇率行情",
        font: { size: compact ? 12.5 : 14.5, weight: "bold" },
        textColor: theme.title,
        lineLimit: 1,
      },
      { type: "spacer" },
      {
        type: "text",
        text: unitLabel,
        font: { size: compact ? 9 : 11, weight: "bold" },
        textColor: theme.sub,
        lineLimit: 1,
      },
      {
        type: "text",
        text: " · " + updateHM,
        font: { size: compact ? 8.5 : 10, weight: "medium" },
        textColor: theme.muted,
        lineLimit: 1,
      },
    ],
  };
}

// 小尺寸：单列紧凑 6 行
function buildSmall(list, unitLabel, updateHM, theme, refreshMin) {
  const rows = list.map((item) => ({
    type: "stack",
    direction: "row",
    alignItems: "center",
    height: 18,
    padding: [0, 7, 0, 7],
    borderRadius: 6,
    backgroundColor: item.isPrimary ? theme.cardHighlightBg : theme.cardBg,
    borderWidth: 0.5,
    borderColor: theme.cardBorder,
    children: [
      {
        type: "text",
        text: item.label,
        font: { size: 9.5, weight: "semibold" },
        textColor: theme.sub,
        minScale: 0.8,
        lineLimit: 1,
      },
      { type: "spacer" },
      {
        type: "text",
        text: priceText(item.price),
        font: { size: 11, weight: "bold" },
        textColor: item.isPrimary ? theme.primaryVal : theme.valText,
        lineLimit: 1,
      },
    ],
  }));

  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "center",
      padding: [2, 2, 0, 2],
      gap: 4,
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        buildHeader(theme, unitLabel, updateHM, true),
        {
          type: "stack",
          direction: "column",
          gap: 2.5,
          children: rows,
        },
      ],
    },
    theme,
  );
}

// 中尺寸：3×2 Bento 半透明磁贴（精简掉百分比后放大标题与汇率字号）
function buildMediumCard(item, theme) {
  return {
    type: "stack",
    direction: "column",
    alignItems: "start",
    justifyContent: "center",
    flex: 1,
    height: 52,
    padding: [5, 8, 5, 8],
    gap: 2,
    borderRadius: 11,
    backgroundColor: item.isPrimary ? theme.cardHighlightBg : theme.cardBg,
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
            type: "text",
            text: item.label,
            font: { size: 10.5, weight: "semibold" },
            textColor: theme.sub,
            minScale: 0.82,
            lineLimit: 1,
          },
          { type: "spacer" },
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
            font: { size: 20.5, weight: "bold" },
            textColor: item.isPrimary ? theme.primaryVal : theme.valText,
            minScale: 0.8,
            lineLimit: 1,
          },
          { type: "spacer" },
        ],
      },
    ],
  };
}

function buildMedium(list, unitLabel, updateHM, theme, refreshMin) {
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
        buildHeader(theme, unitLabel, updateHM, false),
        {
          type: "stack",
          direction: "column",
          gap: 6,
          children: [
            {
              type: "stack",
              direction: "row",
              gap: 5,
              height: 52,
              children: [
                buildMediumCard(list[0], theme),
                buildMediumCard(list[1], theme),
                buildMediumCard(list[2], theme),
              ],
            },
            {
              type: "stack",
              direction: "row",
              gap: 5,
              height: 52,
              children: [
                buildMediumCard(list[3], theme),
                buildMediumCard(list[4], theme),
                buildMediumCard(list[5], theme),
              ],
            },
          ],
        },
      ],
    },
    theme,
  );
}

// 大尺寸：单列全宽 6 张卡片（国旗代码 + 中文名 + 大字汇率）
function buildLarge(list, unitLabel, updateHM, theme, refreshMin) {
  const rows = list.map((item) => ({
    type: "stack",
    direction: "row",
    alignItems: "center",
    height: 42,
    padding: [0, 12, 0, 12],
    borderRadius: 11,
    backgroundColor: item.isPrimary ? theme.cardHighlightBg : theme.cardBg,
    borderWidth: 0.5,
    borderColor: theme.cardBorder,
    children: [
      {
        type: "text",
        text: item.label,
        font: { size: 14, weight: "bold" },
        textColor: theme.title,
        lineLimit: 1,
      },
      { type: "spacer", length: 6 },
      {
        type: "text",
        text: item.cnName,
        font: { size: 11.5, weight: "medium" },
        textColor: theme.muted,
        lineLimit: 1,
      },
      { type: "spacer" },
      {
        type: "text",
        text: priceText(item.price),
        font: { size: 20, weight: "bold" },
        textColor: item.isPrimary ? theme.primaryVal : theme.valText,
        lineLimit: 1,
      },
    ],
  }));

  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "center",
      padding: [4, 2, 0, 2],
      gap: 7,
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        buildHeader(theme, unitLabel, updateHM, false),
        {
          type: "stack",
          direction: "column",
          gap: 6,
          children: rows,
        },
      ],
    },
    theme,
  );
}

// 锁屏小组件适配
function buildAccessory(family, list, refreshMin) {
  const usd = plainRateText(list[0].price);
  const eur = plainRateText(list[1].price);
  const jpy = plainRateText(list[4].price);

  if (family === "accessoryInline") {
    return {
      type: "widget",
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        {
          type: "text",
          text: `🇺🇸${usd} 🇪🇺${eur} 🇯🇵${jpy}`,
          font: { size: 12 },
        },
      ],
    };
  }
  if (family === "accessoryRectangular") {
    return {
      type: "widget",
      direction: "column",
      gap: 3,
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        {
          type: "text",
          text: `🇺🇸 USD: ¥${usd}`,
          font: { size: 12, weight: "bold" },
        },
        {
          type: "text",
          text: `🇪🇺 EUR: ¥${eur}`,
          font: { size: 12, weight: "bold" },
        },
        {
          type: "text",
          text: `🇯🇵 100JPY: ¥${jpy}`,
          font: { size: 12, weight: "bold" },
        },
      ],
    };
  }
  return {
    type: "widget",
    direction: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    refreshAfter: nextRefreshISO(refreshMin),
    children: [
      {
        type: "image",
        src: "sf-symbol:dollarsign.circle",
        width: 18,
        height: 18,
      },
      {
        type: "text",
        text: usd,
        font: { size: 11, weight: "bold" },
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
          color: theme.error,
        },
        {
          type: "text",
          text: "汇率数据暂不可用",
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
  const fxType = String(env.FX_TYPE || "cny").toLowerCase();
  const refreshMin = toNum(env.REFRESH_MIN) || 60;
  const family = (ctx && ctx.widgetFamily) || "systemMedium";
  const theme = getTheme(style);

  try {
    const list = await resolveAllRates(ctx, fxType);
    const hasAny = list.some((it) => it.price !== null);
    if (!hasAny) {
      return errorWidget("汇率数据为空", theme);
    }

    if (
      family === "accessoryInline" ||
      family === "accessoryRectangular" ||
      family === "accessoryCircular"
    ) {
      return buildAccessory(family, list, refreshMin);
    }

    const unitLabel = fxType === "cnh" ? "CNH" : "CNY";
    const updateHM = formatNowHM();

    if (family === "systemSmall") {
      return buildSmall(list, unitLabel, updateHM, theme, refreshMin);
    }
    if (family === "systemLarge" || family === "systemExtraLarge") {
      return buildLarge(list, unitLabel, updateHM, theme, refreshMin);
    }

    return buildMedium(list, unitLabel, updateHM, theme, refreshMin);
  } catch (e) {
    const errMsg = e && e.message ? e.message : String(e);
    console.log("【汇率】异常: " + errMsg);
    return errorWidget(errMsg, theme);
  }
}
