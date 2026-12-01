// 汇率行情看板（Egern 透明玻璃版 · 精简加固）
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

function nextRefreshISO(refreshMin) {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const day = d.getUTCDay();
  const hour = d.getUTCHours();
  const closed =
    day === 0 || (day === 6 && hour >= 6) || (day === 1 && hour < 6);
  const baseMin = Math.max(15, Math.min(360, refreshMin || 60));
  const finalMin = closed ? Math.max(baseMin, 240) : baseMin;
  return new Date(Date.now() + finalMin * 60 * 1000).toISOString();
}

function formatNowHM() {
  const d = new Date();
  return (
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}

async function readText(resp) {
  try {
    if (!resp) return "";
    if (typeof resp === "string") return resp;
    if (typeof resp.text === "function") return await resp.text();
    if (typeof resp.body === "string") return resp.body;
    if (typeof resp.data === "string") return resp.data;
  } catch (e) {}
  return "";
}

async function readJson(resp) {
  try {
    if (!resp) return null;
    if (typeof resp.json === "function") return await resp.json();
    const t = await readText(resp);
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}

// ==================== 并发数据源 ====================

async function fetchSinaFx(ctx) {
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
    const resp = await ctx.http.get(
      "https://hq.sinajs.cn/list=" + codes.join(","),
      {
        timeout: 3500,
        headers: {
          "User-Agent": UA_MOBILE,
          Referer: "https://finance.sina.com.cn/",
        },
      },
    );
    const text = await readText(resp);
    const re = /hq_str_(fx_s[a-z]+)="([^"]+)"/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      const p = m[2].split(",");
      const v = toNum(p[1]) || toNum(p[8]);
      if (v !== null && v > 0) out[m[1]] = v;
    }
  } catch (e) {}
  return out;
}

async function fetchErApi(ctx) {
  const urls = [
    "https://api.exchangerate-api.com/v4/latest/USD",
    "https://open.er-api.com/v6/latest/USD",
  ];
  for (let i = 0; i < urls.length; i++) {
    try {
      const resp = await ctx.http.get(urls[i], { timeout: 4000 });
      const j = await readJson(resp);
      const r = j && j.rates ? j.rates : null;
      const cny = r ? toNum(r.CNY) : null;
      if (cny && cny > 0) {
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
  if (code === "USD") return val > 5 && val < 10;
  if (code === "EUR") return val > 5.5 && val < 12;
  if (code === "GBP") return val > 6.5 && val < 14;
  if (code === "HKD") return val > 0.6 && val < 1.5;
  if (code === "JPY") return val > 2 && val < 10;
  if (code === "KRW") return val > 2 && val < 10;
  return val > 0;
}

async function resolveAllRates(ctx, fxType) {
  const [sina, backup] = await Promise.all([
    fetchSinaFx(ctx),
    fetchErApi(ctx),
  ]);

  const useCnh = fxType === "cnh";
  const sUsdCny = sina.fx_susdcny !== undefined ? sina.fx_susdcny : null;
  const sUsdCnh = sina.fx_susdcnh !== undefined ? sina.fx_susdcnh : null;

  let cnhRatio = 1;
  if (useCnh && validRange("USD", sUsdCnh) && validRange("USD", sUsdCny)) {
    cnhRatio = sUsdCnh / sUsdCny;
  }

  const norm = (raw, threshold, mult, applyRatio) => {
    if (raw === null || raw === undefined) return null;
    const base = raw < threshold ? raw * mult : raw;
    return applyRatio ? base * cnhRatio : base;
  };

  const raw = {
    USD:
      useCnh && validRange("USD", sUsdCnh)
        ? sUsdCnh
        : norm(sUsdCny, 0, 1, false),
    EUR: norm(sina.fx_seurcny, 0, 1, useCnh),
    GBP: norm(sina.fx_sgbpcny, 0, 1, useCnh),
    HKD: norm(sina.fx_shkdcny, 0, 1, useCnh),
    JPY: norm(sina.fx_sjpycny, 0.5, 100, useCnh),
    KRW: norm(sina.fx_skrwcny, 0.05, 1000, useCnh),
  };

  if (backup) {
    const scale =
      useCnh && validRange("USD", sUsdCnh) && backup.USD > 0
        ? sUsdCnh / backup.USD
        : 1;
    for (const k of Object.keys(raw)) {
      if (!validRange(k, raw[k]) && backup[k] !== null) {
        const v = backup[k] * scale;
        if (validRange(k, v)) raw[k] = v;
      }
    }
  }

  const meta = [
    ["USD", "🇺🇸 USD", "美元", true],
    ["EUR", "🇪🇺 EUR", "欧元", false],
    ["GBP", "🇬🇧 GBP", "英镑", false],
    ["HKD", "🇭🇰 HKD", "港币", false],
    ["JPY", "🇯🇵 100JPY", "100日元", false],
    ["KRW", "🇰🇷 1000KRW", "1000韩元", false],
  ];

  return meta.map(([code, label, cnName, isPrimary]) => ({
    code,
    label,
    cnName,
    isPrimary,
    price: validRange(code, raw[code]) ? raw[code] : null,
  }));
}

// ==================== 多尺寸 UI ====================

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

function buildSmall(list, unitLabel, updateHM, theme, refreshMin) {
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
          children: list.map((item) => ({
            type: "stack",
            direction: "row",
            alignItems: "center",
            height: 18,
            padding: [0, 7, 0, 7],
            borderRadius: 6,
            backgroundColor: item.isPrimary
              ? theme.cardHighlightBg
              : theme.cardBg,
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
          })),
        },
      ],
    },
    theme,
  );
}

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

function buildLarge(list, unitLabel, updateHM, theme, refreshMin) {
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
          children: list.map((item) => ({
            type: "stack",
            direction: "row",
            alignItems: "center",
            height: 42,
            padding: [0, 12, 0, 12],
            borderRadius: 11,
            backgroundColor: item.isPrimary
              ? theme.cardHighlightBg
              : theme.cardBg,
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
          })),
        },
      ],
    },
    theme,
  );
}

function buildAccessory(family, list, refreshMin) {
  const usd = plainRateText(list[0].price);
  const eur = plainRateText(list[1].price);
  const jpy = plainRateText(list[4].price);

  if (family === "accessoryInline") {
    return {
      type: "widget",
      refreshAfter: nextRefreshISO(refreshMin),
      children: [
        { type: "text", text: `🇺🇸${usd} 🇪🇺${eur} 🇯🇵${jpy}`, font: { size: 12 } },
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
        { type: "text", text: `🇺🇸 USD: ¥${usd}`, font: { size: 12, weight: "bold" } },
        { type: "text", text: `🇪🇺 EUR: ¥${eur}`, font: { size: 12, weight: "bold" } },
        { type: "text", text: `🇯🇵 100JPY: ¥${jpy}`, font: { size: 12, weight: "bold" } },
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
      { type: "image", src: "sf-symbol:dollarsign.circle", width: 18, height: 18 },
      { type: "text", text: usd, font: { size: 11, weight: "bold" } },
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
    if (!list.some((it) => it.price !== null)) {
      return errorWidget("接口返回为空", theme);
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
// === 脚本结束 ===
