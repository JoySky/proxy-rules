// 贵金属看板（Egern 透明玻璃版）
// 1) 保留：国际黄金 / 国际白银 / 上海黄金 / 上海白银（统一人民币/克）
// 2) 默认中号：2x2 半透明 Bento 磁贴布局
// 3) 大号：增加近 30 日价格走势图（原生矢量柱状走势，适配透明背景）
// 4) 环境变量：WIDGET_STYLE (glass/classic)、CHART_MODE (both/gold/silver)、COLOR_MODE (intl/cn)

const PAGE_URL = "https://www.ip138.com/gold/";
const MARKETS = [
  "国际黄金现货",
  "国际白银现货",
  "上海黄金现货",
  "上海白银现货",
];

function getTheme(style, colorMode) {
  const isGlass = style !== "classic";
  const cnColor = colorMode === "cn"; // true: 红涨绿跌, false: 绿涨红跌

  const upLight = cnColor ? "#D93025" : "#15803D";
  const upDark = cnColor ? "#FF453A" : "#30D158";
  const downLight = cnColor ? "#15803D" : "#D93025";
  const downDark = cnColor ? "#30D158" : "#FF453A";

  const upBgLight = cnColor
    ? "rgba(217, 48, 37, 0.12)"
    : "rgba(21, 128, 61, 0.12)";
  const upBgDark = cnColor
    ? "rgba(255, 69, 58, 0.18)"
    : "rgba(48, 209, 88, 0.18)";
  const downBgLight = cnColor
    ? "rgba(21, 128, 61, 0.12)"
    : "rgba(217, 48, 37, 0.12)";
  const downBgDark = cnColor
    ? "rgba(48, 209, 88, 0.18)"
    : "rgba(255, 69, 58, 0.18)";

  if (isGlass) {
    return {
      isGlass: true,
      title: { light: "#1C1C1E", dark: "#FFFFFF" },
      sub: { light: "#5C5C60", dark: "#EBEBF5A6" },
      muted: { light: "#8E8E93", dark: "#EBEBF566" },
      gold: { light: "#A87300", dark: "#FFD60A" },
      goldSoft: { light: "rgba(184, 134, 11, 0.32)", dark: "rgba(255, 214, 10, 0.30)" },
      goldMid: { light: "rgba(184, 134, 11, 0.68)", dark: "rgba(255, 214, 10, 0.72)" },
      silver: { light: "#3B4A5E", dark: "#E2E8F0" },
      silverAccent: { light: "#0284C7", dark: "#7DD3FC" },
      silverSoft: { light: "rgba(2, 132, 199, 0.28)", dark: "rgba(125, 211, 252, 0.28)" },
      silverMid: { light: "rgba(2, 132, 199, 0.65)", dark: "rgba(125, 211, 252, 0.68)" },
      cardGoldBg: { light: "rgba(217, 155, 0, 0.08)", dark: "rgba(255, 214, 10, 0.09)" },
      cardSilverBg: { light: "rgba(56, 139, 253, 0.07)", dark: "rgba(148, 163, 184, 0.10)" },
      cardBg: { light: "rgba(120, 120, 128, 0.08)", dark: "rgba(255, 255, 255, 0.07)" },
      cardBorder: { light: "rgba(0, 0, 0, 0.07)", dark: "rgba(255, 255, 255, 0.13)" },
      pillBg: { light: "rgba(0, 0, 0, 0.06)", dark: "rgba(255, 255, 255, 0.10)" },
      divider: { light: "rgba(0, 0, 0, 0.08)", dark: "rgba(255, 255, 255, 0.10)" },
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
    goldSoft: "rgba(255, 214, 10, 0.28)",
    goldMid: "rgba(255, 214, 10, 0.72)",
    silver: "#F1F5F9",
    silverAccent: "#7DD3FC",
    silverSoft: "rgba(125, 211, 252, 0.28)",
    silverMid: "rgba(125, 211, 252, 0.68)",
    cardGoldBg: "rgba(255, 214, 10, 0.08)",
    cardSilverBg: "rgba(125, 211, 252, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.06)",
    cardBorder: "rgba(255, 255, 255, 0.10)",
    pillBg: "rgba(255, 255, 255, 0.10)",
    divider: "rgba(255, 255, 255, 0.10)",
    up: upDark,
    down: downDark,
    upBg: upBgDark,
    downBg: downBgDark,
  };
}

function withRootBg(widget, theme) {
  // glass 透明模式：根容器完全不设 backgroundColor / backgroundGradient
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
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function avg(arr) {
  if (!arr || arr.length === 0) return null;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function priceText(v) {
  return v === null || !Number.isFinite(v) ? "--" : "¥" + round2(v).toFixed(2);
}

function signedPriceText(v) {
  if (v === null || !Number.isFinite(v)) return "--";
  const x = round2(v);
  return (x >= 0 ? "+¥" : "-¥") + Math.abs(x).toFixed(2);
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

function formatDateMD(str) {
  if (!str || str.length < 10) return "";
  return str.slice(5, 10);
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
  } catch (e) {
    console.log("【贵金属】readText失败: " + (e && e.message ? e.message : e));
  }
  return "";
}

function parseMarketsCnyPerGram(html) {
  const out = {};
  if (!html) return out;
  for (let i = 0; i < MARKETS.length; i++) {
    const n = MARKETS[i];
    const re = new RegExp(
      "<td>\\s*" +
        n +
        '\\s*<\\/td>[\\s\\S]{0,500}?<span class="value">([\\d.]+)<\\/span>[\\s\\S]{0,260}?<span class="value">([\\d.]+)<\\/span>',
    );
    const m = html.match(re);
    if (m) {
      out[n] = {
        tradeRaw: toNum(m[1]),
        cnyPerGram: toNum(m[2]),
      };
    }
  }
  return out;
}

function parseUpdate(html) {
  if (!html) return "";
  const m = html.match(
    /<span>\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s*<\/span>/,
  );
  return m ? m[1] : "";
}

async function fetchIp138Html(ctx) {
  try {
    const resp = await ctx.http.get(PAGE_URL, {
      timeout: 12000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
        Referer: "https://www.ip138.com/",
      },
    });
    const html = await readText(resp);
    return html && html.length >= 500 ? html : "";
  } catch (e) {
    console.log("【贵金属】ip138获取失败");
    return "";
  }
}

async function fetchUsdCnh(ctx) {
  try {
    const u =
      "https://push2.eastmoney.com/api/qt/stock/get?secid=133.USDCNH&fields=f43";
    const r = await ctx.http.get(u, { timeout: 10000 });
    const t = await readText(r);
    const j = JSON.parse(t);
    const raw = j && j.data ? toNum(j.data.f43) : null;
    return raw === null ? null : raw / 10000;
  } catch (e) {
    console.log("【贵金属】汇率获取失败");
    return null;
  }
}

async function fetchMetalKline30(ctx, secid, usdcnh) {
  try {
    if (usdcnh === null) return { series: [], avg30: null, latest: null };
    const url =
      "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" +
      secid +
      "&klt=101&fqt=0&lmt=30&end=20500101&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58";
    const r = await ctx.http.get(url, { timeout: 12000 });
    const t = await readText(r);
    const j = JSON.parse(t);
    const lines = j && j.data && j.data.klines ? j.data.klines : null;
    if (!lines || lines.length === 0) {
      return { series: [], avg30: null, latest: null };
    }

    const series = [];
    for (let i = 0; i < lines.length; i++) {
      const p = String(lines[i]).split(",");
      if (p.length < 3) continue;
      const closeUsdPerOz = toNum(p[2]);
      if (closeUsdPerOz === null) continue;
      const val = round2((closeUsdPerOz * usdcnh) / 31.1034768);
      series.push({ date: p[0], value: val });
    }

    const vals = series.map((x) => x.value);
    const a = avg(vals);
    return {
      series,
      avg30: a === null ? null : round2(a),
      latest: vals.length > 0 ? vals[vals.length - 1] : null,
    };
  } catch (e) {
    console.log("【贵金属】30日K线获取失败: " + secid);
    return { series: [], avg30: null, latest: null };
  }
}

function finalizeSeries(rawSeries, livePrice) {
  if (!rawSeries || rawSeries.length === 0) {
    return { series: [], min: null, max: null, avg30: null, changePct: null };
  }
  const series = rawSeries.map((item) => ({
    date: item.date,
    value: item.value,
  }));
  // 将最后一个点同步为当日实时价，保证走势末端与顶部报价一致
  if (livePrice !== null) {
    series[series.length - 1].value = round2(livePrice);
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
  const first = series[0].value;
  const last = series[series.length - 1].value;
  return {
    series,
    min: round2(min),
    max: round2(max),
    avg30: a === null ? null : round2(a),
    changePct: calcDiffPct(last, first),
  };
}

function buildHeader(theme, updateHM, compact) {
  return {
    type: "stack",
    direction: "row",
    alignItems: "center",
    children: [
      {
        type: "image",
        src: "sf-symbol:sparkles",
        width: compact ? 11 : 12,
        height: compact ? 11 : 12,
        color: theme.gold,
      },
      { type: "spacer", length: 5 },
      {
        type: "text",
        text: compact ? "贵金属" : "贵金属行情",
        font: { size: compact ? 12 : 13, weight: "semibold" },
        textColor: theme.title,
        lineLimit: 1,
      },
      { type: "spacer", length: 5 },
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        padding: [1, 5, 1, 5],
        borderRadius: 5,
        backgroundColor: theme.pillBg,
        children: [
          {
            type: "text",
            text: "元/克",
            font: { size: 8.5, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
        ],
      },
      { type: "spacer" },
      {
        type: "text",
        text: updateHM,
        font: { size: 9.5, weight: "medium" },
        textColor: theme.muted,
        lineLimit: 1,
      },
    ],
  };
}

function buildMetalCard(opts, theme) {
  const isGold = opts.kind === "gold";
  const accentColor = isGold ? theme.gold : theme.silver;
  const dotColor = isGold ? theme.gold : theme.silverAccent;
  const cardBg = isGold ? theme.cardGoldBg : theme.cardSilverBg;

  const badgeVal = opts.badgePct;
  const hasBadge = badgeVal !== null && Number.isFinite(badgeVal);
  const badgeColor = !hasBadge
    ? theme.muted
    : badgeVal >= 0
      ? theme.up
      : theme.down;
  const badgeBg = !hasBadge
    ? theme.pillBg
    : badgeVal >= 0
      ? theme.upBg
      : theme.downBg;

  return {
    type: "stack",
    direction: "column",
    alignItems: "start",
    justifyContent: "center",
    flex: 1,
    padding: [6, 9, 6, 9],
    gap: 3,
    borderRadius: 12,
    backgroundColor: cardBg,
    borderWidth: 0.5,
    borderColor: theme.cardBorder,
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "stack",
            direction: "row",
            width: 5,
            height: 5,
            borderRadius: 3,
            backgroundColor: dotColor,
            children: [{ type: "spacer" }],
          },
          { type: "spacer", length: 4 },
          {
            type: "text",
            text: opts.title,
            font: { size: 10.5, weight: "medium" },
            textColor: theme.sub,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "stack",
            direction: "row",
            alignItems: "center",
            padding: [1, 4.5, 1, 4.5],
            borderRadius: 4,
            backgroundColor: badgeBg,
            children: [
              {
                type: "text",
                text: hasBadge ? pctText(badgeVal) : opts.fallbackTag || "--",
                font: { size: 8.5, weight: "semibold" },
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
            text: priceText(opts.price),
            font: { size: 16.5, weight: "bold" },
            textColor: accentColor,
            minScale: 0.68,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text: opts.subText,
            font: { size: 8.8, weight: "medium" },
            textColor: theme.muted,
            minScale: 0.78,
            lineLimit: 1,
          },
        ],
      },
    ],
  };
}

function buildFourCardGrid(model, theme) {
  return {
    type: "stack",
    direction: "column",
    gap: 6,
    children: [
      {
        type: "stack",
        direction: "row",
        gap: 6,
        children: [
          buildMetalCard(
            {
              title: "国际黄金",
              kind: "gold",
              price: model.intlGold.price,
              badgePct: model.intlGold.diffPct,
              subText: "均 " + priceText(model.intlGold.avg30),
            },
            theme,
          ),
          buildMetalCard(
            {
              title: "国际白银",
              kind: "silver",
              price: model.intlSilver.price,
              badgePct: model.intlSilver.diffPct,
              subText: "均 " + priceText(model.intlSilver.avg30),
            },
            theme,
          ),
        ],
      },
      {
        type: "stack",
        direction: "row",
        gap: 6,
        children: [
          buildMetalCard(
            {
              title: "上海黄金",
              kind: "gold",
              price: model.shGold.price,
              badgePct: model.shGold.spreadPct,
              fallbackTag: "现货",
              subText:
                model.shGold.spread !== null
                  ? "差 " + signedPriceText(model.shGold.spread)
                  : "Au现货",
            },
            theme,
          ),
          buildMetalCard(
            {
              title: "上海白银",
              kind: "silver",
              price: model.shSilver.price,
              badgePct: model.shSilver.spreadPct,
              fallbackTag: "现货",
              subText:
                model.shSilver.spread !== null
                  ? "差 " + signedPriceText(model.shSilver.spread)
                  : "Ag现货",
            },
            theme,
          ),
        ],
      },
    ],
  };
}

function buildTrendChartSection(opts, theme, chartHeight) {
  const { title, kind, trend } = opts;
  const isGold = kind === "gold";
  const accentColor = isGold ? theme.gold : theme.silverAccent;
  const midColor = isGold ? theme.goldMid : theme.silverMid;
  const softColor = isGold ? theme.goldSoft : theme.silverSoft;

  const series = trend && trend.series ? trend.series : [];
  if (series.length === 0) {
    return {
      type: "stack",
      direction: "column",
      alignItems: "center",
      justifyContent: "center",
      height: chartHeight + 28,
      children: [
        {
          type: "text",
          text: title + " 暂无30日走势数据",
          font: { size: 10 },
          textColor: theme.muted,
        },
      ],
    };
  }

  const min = trend.min;
  const max = trend.max;
  const avgVal = trend.avg30;
  const span = max - min;
  const minBarH = 6;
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
          height: h,
          borderRadius: 2,
          backgroundColor: barColor,
          children: [{ type: "spacer" }],
        },
      ],
    });
  }

  const startLabel = formatDateMD(series[0].date);
  const midLabel = formatDateMD(series[Math.floor(series.length / 2)].date);
  const endLabel = formatDateMD(series[series.length - 1].date) || "今日";

  const chgColor =
    trend.changePct === null
      ? theme.muted
      : trend.changePct >= 0
        ? theme.up
        : theme.down;

  return {
    type: "stack",
    direction: "column",
    gap: 4,
    children: [
      {
        type: "stack",
        direction: "row",
        alignItems: "center",
        children: [
          {
            type: "text",
            text: title,
            font: { size: 10.5, weight: "semibold" },
            textColor: theme.title,
            lineLimit: 1,
          },
          { type: "spacer", length: 5 },
          {
            type: "text",
            text: pctText(trend.changePct),
            font: { size: 9.5, weight: "semibold" },
            textColor: chgColor,
            lineLimit: 1,
          },
          { type: "spacer" },
          {
            type: "text",
            text:
              "低 " +
              priceText(min) +
              " · 高 " +
              priceText(max),
            font: { size: 8.8, weight: "medium" },
            textColor: theme.muted,
            minScale: 0.8,
            lineLimit: 1,
          },
        ],
      },
      {
        type: "stack",
        direction: "row",
        alignItems: "end",
        gap: 2.5,
        height: chartHeight,
        children: bars,
      },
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

function buildSmall(model, theme) {
  const row = (label, price, color) => ({
    type: "stack",
    direction: "row",
    alignItems: "center",
    padding: [4, 7, 4, 7],
    borderRadius: 8,
    backgroundColor: theme.cardBg,
    borderWidth: 0.5,
    borderColor: theme.cardBorder,
    children: [
      {
        type: "text",
        text: label,
        font: { size: 10, weight: "medium" },
        textColor: theme.sub,
        lineLimit: 1,
      },
      { type: "spacer" },
      {
        type: "text",
        text: priceText(price),
        font: { size: 11.5, weight: "bold" },
        textColor: color,
        minScale: 0.75,
        lineLimit: 1,
      },
    ],
  });

  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "start",
      padding: [10, 11, 10, 11],
      gap: 4.5,
      refreshAfter: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
      children: [
        buildHeader(theme, model.updateHM, true),
        { type: "spacer", length: 1 },
        row("国际黄金", model.intlGold.price, theme.gold),
        row("国际白银", model.intlSilver.price, theme.silver),
        row("上海黄金", model.shGold.price, theme.gold),
        row("上海白银", model.shSilver.price, theme.silver),
        { type: "spacer" },
      ],
    },
    theme,
  );
}

function buildMedium(model, theme) {
  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "start",
      padding: [10, 12, 10, 12],
      gap: 7,
      refreshAfter: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
      children: [
        buildHeader(theme, model.updateHM, false),
        buildFourCardGrid(model, theme),
        { type: "spacer" },
      ],
    },
    theme,
  );
}

function buildLarge(model, theme, chartMode) {
  const chartChildren = [];

  if (chartMode === "gold") {
    chartChildren.push(
      buildTrendChartSection(
        {
          title: "国际黄金 · 近30日走势",
          kind: "gold",
          trend: model.intlGold.trend,
        },
        theme,
        102,
      ),
    );
  } else if (chartMode === "silver") {
    chartChildren.push(
      buildTrendChartSection(
        {
          title: "国际白银 · 近30日走势",
          kind: "silver",
          trend: model.intlSilver.trend,
        },
        theme,
        102,
      ),
    );
  } else {
    // 默认双走势图：国际黄金 + 国际白银
    chartChildren.push(
      buildTrendChartSection(
        {
          title: "国际黄金 · 30日走势",
          kind: "gold",
          trend: model.intlGold.trend,
        },
        theme,
        42,
      ),
    );
    chartChildren.push({
      type: "stack",
      direction: "row",
      height: 0.5,
      backgroundColor: theme.divider,
      children: [{ type: "spacer" }],
    });
    chartChildren.push(
      buildTrendChartSection(
        {
          title: "国际白银 · 30日走势",
          kind: "silver",
          trend: model.intlSilver.trend,
        },
        theme,
        38,
      ),
    );
  }

  return withRootBg(
    {
      type: "widget",
      direction: "column",
      alignItems: "start",
      justifyContent: "start",
      padding: [12, 13, 12, 13],
      gap: 8,
      refreshAfter: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
      children: [
        buildHeader(theme, model.updateHM, false),
        buildFourCardGrid(model, theme),
        {
          type: "stack",
          direction: "column",
          gap: 7,
          padding: [9, 10, 8, 10],
          borderRadius: 14,
          backgroundColor: theme.cardBg,
          borderWidth: 0.5,
          borderColor: theme.cardBorder,
          children: chartChildren,
        },
        { type: "spacer" },
      ],
    },
    theme,
  );
}

function buildInline(model) {
  return {
    type: "widget",
    refreshAfter: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
    children: [
      {
        type: "text",
        text:
          "国际金 " +
          priceText(model.intlGold.price) +
          " | 沪金 " +
          priceText(model.shGold.price),
        font: { size: 12 },
      },
    ],
  };
}

function errorWidget(msg, theme) {
  return withRootBg(
    {
      type: "widget",
      padding: 14,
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
  const chartMode = String(env.CHART_MODE || "both").toLowerCase();
  const colorMode = String(env.COLOR_MODE || "intl").toLowerCase();
  const family = (ctx && ctx.widgetFamily) || "systemMedium";
  const theme = getTheme(style, colorMode);

  try {
    const [html, fx] = await Promise.all([
      fetchIp138Html(ctx),
      fetchUsdCnh(ctx),
    ]);

    const markets = parseMarketsCnyPerGram(html);
    const [goldKline, silverKline] = await Promise.all([
      fetchMetalKline30(ctx, "122.XAU", fx),
      fetchMetalKline30(ctx, "122.XAG", fx),
    ]);

    const mIG = markets["国际黄金现货"];
    const mIS = markets["国际白银现货"];
    const mSG = markets["上海黄金现货"];
    const mSS = markets["上海白银现货"];

    const intlGoldPrice =
      mIG && mIG.cnyPerGram !== null ? mIG.cnyPerGram : goldKline.latest;
    const intlSilverPrice =
      mIS && mIS.cnyPerGram !== null ? mIS.cnyPerGram : silverKline.latest;
    const shGoldPrice = mSG && mSG.cnyPerGram !== null ? mSG.cnyPerGram : null;
    const shSilverPrice =
      mSS && mSS.cnyPerGram !== null ? mSS.cnyPerGram : null;

    if (
      intlGoldPrice === null &&
      intlSilverPrice === null &&
      shGoldPrice === null &&
      shSilverPrice === null
    ) {
      return errorWidget("行情数据为空", theme);
    }

    const goldTrend = finalizeSeries(goldKline.series, intlGoldPrice);
    const silverTrend = finalizeSeries(silverKline.series, intlSilverPrice);

    const shGoldSpread =
      shGoldPrice !== null && intlGoldPrice !== null
        ? round2(shGoldPrice - intlGoldPrice)
        : null;
    const shSilverSpread =
      shSilverPrice !== null && intlSilverPrice !== null
        ? round2(shSilverPrice - intlSilverPrice)
        : null;

    const rawUpdate = parseUpdate(html);
    const model = {
      updateHM: rawUpdate ? rawUpdate.slice(11, 16) : formatNowHM(),
      intlGold: {
        price: intlGoldPrice,
        avg30: goldTrend.avg30 !== null ? goldTrend.avg30 : goldKline.avg30,
        diffPct: calcDiffPct(
          intlGoldPrice,
          goldTrend.avg30 !== null ? goldTrend.avg30 : goldKline.avg30,
        ),
        trend: goldTrend,
      },
      intlSilver: {
        price: intlSilverPrice,
        avg30:
          silverTrend.avg30 !== null ? silverTrend.avg30 : silverKline.avg30,
        diffPct: calcDiffPct(
          intlSilverPrice,
          silverTrend.avg30 !== null ? silverTrend.avg30 : silverKline.avg30,
        ),
        trend: silverTrend,
      },
      shGold: {
        price: shGoldPrice,
        spread: shGoldSpread,
        spreadPct: calcDiffPct(shGoldPrice, intlGoldPrice),
      },
      shSilver: {
        price: shSilverPrice,
        spread: shSilverSpread,
        spreadPct: calcDiffPct(shSilverPrice, intlSilverPrice),
      },
    };

    if (family === "systemSmall") return buildSmall(model, theme);
    if (family === "accessoryInline") return buildInline(model);
    if (family === "systemLarge" || family === "systemExtraLarge") {
      return buildLarge(model, theme, chartMode);
    }

    // 默认中等尺寸
    return buildMedium(model, theme);
  } catch (e) {
    console.log("【贵金属】异常: " + (e && e.message ? e.message : e));
    return errorWidget("网络或解析异常", theme);
  }
}
