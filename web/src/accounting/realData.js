const FIXED_KEYWORDS = ["房贷", "房租", "生活费", "按揭", "居家物业"];
const CATEGORY_TONE_MAP = {
  食品酒水: "food",
  行车交通: "drive",
  医疗保健: "health",
  休闲娱乐: "fun",
};
const CATEGORY_SEGMENT_COLORS = ["#154734", "#b24d2a", "#8b6b2f", "#6c4a8b", "#2f6b6b", "#8a3f55", "#5b6b2f"];
const LEDGER_ASSET_URL = new URL("../../accounting-month-ledger.js", import.meta.url).href;

function sortKeys(keys) {
  return [...keys].sort((left, right) => left.localeCompare(right));
}

function formatCompactAmount(value) {
  const numeric = Number(value) || 0;
  const hasFraction = !Number.isInteger(numeric);
  return numeric.toLocaleString("zh-CN", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

function formatSignedAmount(value) {
  return `${value >= 0 ? "+" : "-"}${formatCompactAmount(Math.abs(value))}`;
}

export function buildLedgerEntryId(row) {
  if (row.id) return row.id;
  return [
    row.type || "",
    row.dateTime || "",
    row.category || "",
    row.subcategory?.trim() || "",
    row.account || "",
    row.amount || "",
    row.merchant || "",
    row.note || "",
  ].join("|");
}

function groupEntriesByCategory(entries) {
  const grouped = new Map();

  entries.forEach((item) => {
    const current = grouped.get(item.category) || { category: item.category, amount: 0, count: 0 };
    current.amount += item.amount || 0;
    current.count += item.count || 0;
    grouped.set(item.category, current);
  });

  return [...grouped.values()];
}

function buildCategoryAggregate(records) {
  const allAmountEntries = records.flatMap((record) => record.amount || []);
  const allCountEntries = records.flatMap((record) => record.count || []);
  const amount = groupEntriesByCategory(allAmountEntries).sort((a, b) => b.amount - a.amount);
  const count = groupEntriesByCategory(allCountEntries).sort((a, b) => b.count - a.count);
  const total = amount.reduce((sum, item) => sum + item.amount, 0);
  const totalCount = count.reduce((sum, item) => sum + item.count, 0);
  return { amount, count, total, totalCount };
}

function buildIncomeAggregate(records) {
  const amount = groupEntriesByCategory(records.flatMap((record) => record.amount || [])).sort((a, b) => b.amount - a.amount);
  const total = amount.reduce((sum, item) => sum + item.amount, 0);
  const totalCount = amount.reduce((sum, item) => sum + item.count, 0);
  return { amount, total, totalCount };
}

function buildAggregateFromRows(rows, type) {
  const entries = rows
    .filter((row) => row.type === type)
    .map((row) => ({
      category: row.category || "未分类",
      amount: Math.abs(Number(String(row.amount).replace(/,/g, ""))) || 0,
      count: 1,
    }));
  const amount = groupEntriesByCategory(entries).sort((a, b) => b.amount - a.amount);
  const count = [...amount].sort((a, b) => b.count - a.count);
  const total = amount.reduce((sum, item) => sum + item.amount, 0);
  const totalCount = count.reduce((sum, item) => sum + item.count, 0);
  return { amount, count, total, totalCount };
}

function getFixedBills(rows) {
  const groups = new Map();

  rows
    .filter((row) => row.type === "expense")
    .filter((row) => FIXED_KEYWORDS.some((keyword) => `${row.category} ${row.subcategory} ${row.note}`.includes(keyword)))
    .forEach((row) => {
      const title = row.subcategory.trim() || row.category;
      const amount = Math.abs(Number(String(row.amount).replace(/,/g, "")));
      const current = groups.get(title);
      if (!current) {
        groups.set(title, { title, meta: `${row.account} · ${row.dateTime.slice(0, 10)}`, amount });
        return;
      }
      current.amount += amount;
    });

  return [...groups.values()]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)
    .map((item) => ({ ...item, amount: formatCompactAmount(item.amount) }));
}

function getTopExpenseCategories(expenseAggregate, limit) {
  return (expenseAggregate.count || [])
    .filter((item) => !FIXED_KEYWORDS.some((keyword) => item.category.includes(keyword)))
    .slice(0, limit)
    .map((item) => ({
      title: item.category,
      count: `${item.count} 笔`,
      amount: formatCompactAmount(item.amount),
      tone: CATEGORY_TONE_MAP[item.category] || "fun",
    }));
}

function getChannelBreakdown(rows) {
  const totals = new Map();
  rows
    .filter((row) => row.type === "expense")
    .forEach((row) => {
      const amount = Math.abs(Number(String(row.amount).replace(/,/g, "")));
      totals.set(row.account, (totals.get(row.account) || 0) + amount);
    });

  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const max = ranked[0]?.[1] || 1;
  return ranked.map(([title, amount]) => ({
    title,
    amount: formatCompactAmount(amount),
    width: `${Math.max(8, Math.round((amount / max) * 100))}%`,
  }));
}

function buildTrendConfig(monthCategories, selectedKey, range) {
  const monthKeys = sortKeys(Object.keys(monthCategories));
  const yearlyTotals = new Map();
  monthKeys.forEach((key) => {
    const year = key.slice(0, 4);
    yearlyTotals.set(year, (yearlyTotals.get(year) || 0) + (monthCategories[key]?.total || 0));
  });
  const yearEntries = [...yearlyTotals.entries()];

  if (range === "year") {
    const yearMonths = monthKeys.filter((key) => key.startsWith(selectedKey)).slice(-6);
    return {
      month: {
        labels: yearMonths.map((key) => `${Number(key.slice(5, 7))}月`),
        values: yearMonths.map((key) => monthCategories[key]?.total || 0),
        caption: "当前年份下，最近 6 个有记录月份的真实支出变化。",
      },
      year: {
        labels: yearEntries.slice(-6).map(([year]) => year),
        values: yearEntries.slice(-6).map(([, value]) => Number(value.toFixed(2))),
        caption: "年度视图按真实月份累计求和，用来看大额支出的年份差异。",
      },
    };
  }

  if (range === "all") {
    const recentMonths = monthKeys.slice(-6);
    return {
      month: {
        labels: recentMonths.map((key) => `${Number(key.slice(5, 7))}月`),
        values: recentMonths.map((key) => monthCategories[key]?.total || 0),
        caption: "全部范围下，月度趋势仍按最近 6 个有记录月份展示。",
      },
      year: {
        labels: yearEntries.slice(-6).map(([year]) => year),
        values: yearEntries.slice(-6).map(([, value]) => Number(value.toFixed(2))),
        caption: "全部范围下的年度汇总，用来判断长期支出结构。",
      },
    };
  }

  const selectedIndex = Math.max(0, monthKeys.indexOf(selectedKey));
  const recentMonths = monthKeys.slice(Math.max(0, selectedIndex - 5), selectedIndex + 1);
  return {
    month: {
      labels: recentMonths.map((key) => `${Number(key.slice(5, 7))}月`),
      values: recentMonths.map((key) => monthCategories[key]?.total || 0),
      caption: "最近 6 个月按真实月度支出汇总，金额直接来自原始账本分类聚合。",
    },
    year: {
      labels: yearEntries.slice(-6).map(([year]) => year),
      values: yearEntries.slice(-6).map(([, value]) => Number(value.toFixed(2))),
      caption: "年度视图按真实月份累计求和，用来看大额支出的年份差异。",
    },
  };
}

function buildCategoryConfig(aggregate, modeKey, flowKey) {
  const entries = aggregate?.[modeKey] || [];
  const total = entries.reduce((sum, item) => sum + (modeKey === "amount" ? item.amount : item.count), 0) || 1;
  const visibleEntries = [];
  let consumedValue = 0;

  for (let index = 0; index < entries.length; index += 1) {
    const item = entries[index];
    const value = (modeKey === "amount" ? item.amount : item.count) || 0;
    const remainder = total - consumedValue - value;
    const remainderRatio = total > 0 ? remainder / total : 0;
    visibleEntries.push(item);
    consumedValue += value;
    if (index >= 2 && remainderRatio <= 0.05) break;
  }

  const displayEntries =
    visibleEntries.length < entries.length && total - consumedValue > 0
      ? [
          ...visibleEntries,
          {
            category: "其他",
            amount: entries.slice(visibleEntries.length).reduce((sum, item) => sum + (item.amount || 0), 0),
            count: entries.slice(visibleEntries.length).reduce((sum, item) => sum + (item.count || 0), 0),
            isOther: true,
          },
        ]
      : visibleEntries;
  const primary = displayEntries[0];
  const primaryShare = `${((((modeKey === "amount" ? primary?.amount : primary?.count) || 0) / total) * 100).toFixed(1)}%`;
  const primaryWidth = `${Math.max(10, Math.round((((modeKey === "amount" ? primary?.amount : primary?.count) || 0) / total) * 100))}%`;
  const secondary = displayEntries.slice(1).map((item) => ({
    title: item.category,
    meta: `${item.count} 笔 · ${formatCompactAmount(item.amount)}`,
    value: modeKey === "amount" ? `${((item.amount / total) * 100).toFixed(1)}%` : "高频",
    amountLabel: formatCompactAmount(item.amount),
    shareLabel: modeKey === "amount" ? `${((item.amount / total) * 100).toFixed(1)}%` : "高频",
    countLabel: `${item.count} 笔`,
    width: `${Math.max(10, Math.round((((modeKey === "amount" ? item.amount : item.count) || 0) / total) * 100))}%`,
    categories: item.isOther ? entries.slice(visibleEntries.length).map((entry) => entry.category) : [item.category],
    tags: item.isOther ? [flowKey === "income" ? "小额收入汇总" : "小额支出汇总", "尾部分类合并", "已自动合并"] : [item.category],
  }));
  const legendItems = displayEntries.map((item, index) => ({
    color: item.isOther ? "rgba(31, 37, 32, 0.24)" : CATEGORY_SEGMENT_COLORS[index % CATEGORY_SEGMENT_COLORS.length],
    text: `${item.category} ${((((modeKey === "amount" ? item.amount : item.count) || 0) / total) * 100).toFixed(1)}%`,
  }));

  return {
    centerTop: primary?.category || "暂无数据",
    centerBottom: primaryShare,
    primary: {
      title: primary?.category || "暂无数据",
      meta: primary ? `${primary.count} 笔 · ${formatCompactAmount(primary.amount)}` : "0 笔 · 0",
      value: primaryShare,
      amountLabel: formatCompactAmount(primary?.amount || 0),
      shareLabel: primaryShare,
      countLabel: `${primary?.count || 0} 笔`,
      width: primaryWidth,
      categories: primary?.isOther ? entries.slice(visibleEntries.length).map((entry) => entry.category) : [primary?.category || "暂无数据"],
      tags: primary?.isOther
        ? [flowKey === "income" ? "小额收入汇总" : "小额支出汇总", "尾部分类合并", "已自动合并"]
        : [primary?.category || "暂无数据"],
    },
    legend: legendItems,
    segments: displayEntries.map((item, index) => ({
      color: legendItems[index]?.color || CATEGORY_SEGMENT_COLORS[index % CATEGORY_SEGMENT_COLORS.length],
      length: Number(((((modeKey === "amount" ? item.amount : item.count) || 0) / total) * 452).toFixed(0)),
    })),
    secondary,
  };
}

export function buildLedgerGroups(rows) {
  const groups = new Map();
  rows.forEach((row) => {
    const date = row.dateTime.slice(0, 10);
    const subcategory = row.subcategory?.trim() || "";
    const detailParts = row.merchant
      ? [row.merchant, row.account].filter(Boolean)
      : [row.note, row.account].filter(Boolean);
    const detail = [...new Set(detailParts)].join(" · ");
    const list = groups.get(date) || [];
    list.push({
      id: row.source === "manual" ? row.id : row.sourceId || buildLedgerEntryId(row),
      sourceId: row.sourceId || row.id || buildLedgerEntryId(row),
      source: row.source || "ledger",
      icon: row.icon,
      tone: row.tone.trim().replace("tone-", "") || (row.type === "income" ? "income" : "fun"),
      title: subcategory || row.category,
      amount: row.amount,
      meta: detail || row.meta,
      time: row.dateTime.slice(11, 16),
      type: row.type,
      merchant: row.merchant || "",
      account: row.account || "",
      financialAccount: row.financialAccount || "",
      category: row.category || "",
      subcategory,
      transactionNo: row.transactionNo || "",
      note: row.note || "",
      dateTime: row.dateTime,
      autoGeneratedFrom: row.autoGeneratedFrom || "",
    });
    groups.set(date, list);
  });

  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, groupRows]) => ({
      date,
      rows: [...groupRows].sort((left, right) => String(right.dateTime).localeCompare(String(left.dateTime))),
    }));
}

function buildCapturePreview(rows) {
  const latestRow = [...rows]
    .sort((left, right) => String(right.dateTime).localeCompare(String(left.dateTime)))[0];

  if (!latestRow) {
    return {
      amount: "￥0.00",
      fields: [
        { label: "商家", value: "暂无数据" },
        { label: "账户", value: "暂无数据" },
        { label: "分类", value: "暂无数据" },
        { label: "时间", value: "暂无数据" },
      ],
      note: "当前范围内没有可用于确认的最新流水。",
    };
  }

  const amount = Math.abs(Number(String(latestRow.amount).replace(/,/g, ""))).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return {
    amount: `￥${amount}`,
    fields: [
      { label: "商家", value: latestRow.merchant || latestRow.subcategory.trim() || latestRow.category },
      { label: "账户", value: latestRow.account || "未标注账户" },
      {
        label: "分类",
        value: latestRow.subcategory?.trim()
          ? `${latestRow.category} / ${latestRow.subcategory.trim()}`
          : latestRow.category,
      },
      { label: "时间", value: latestRow.dateTime || "未标注时间" },
    ],
    note: `当前按最新真实流水回填，下一步可以把这里接到截图识别结果而不是账本回放。`,
  };
}

function toDatetimeLocalValue(dateTime) {
  if (!dateTime) return "";
  const [datePart, timePart = "00:00:00"] = dateTime.split(" ");
  return `${datePart}T${timePart.slice(0, 5)}`;
}

function uniqueOptions(values, limit = 120) {
  const result = [...new Set(values.filter(Boolean))];
  return Number.isFinite(limit) ? result.slice(0, limit) : result;
}

function normalizeCorrectionText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function isGenericCorrectionText(value) {
  return [
    "收款方备注二维码收款",
    "转账备注微信转账",
    "亲属卡",
    "先乘后付",
  ].includes(value);
}

function buildCorrectionChoiceKey(row) {
  return [row.type || "", row.category || "", row.subcategory?.trim() || "", row.account || ""].join("|");
}

function buildCorrectionRowKey(row) {
  return [
    row.source || "ledger",
    row.sourceId || row.id || "",
    row.dateTime || "",
    row.amount || "",
    row.merchant || "",
    row.note || "",
  ].join("|");
}

function buildCorrectionTextKeys(row) {
  const merchantText = normalizeCorrectionText(row.originalMerchant || row.merchant);
  const noteText = normalizeCorrectionText(row.originalNote || row.note);
  return [
    merchantText,
    isGenericCorrectionText(noteText) ? "" : noteText,
    merchantText && noteText && !isGenericCorrectionText(noteText)
      ? normalizeCorrectionText(`${row.originalMerchant || row.merchant || ""}${row.originalNote || row.note || ""}`)
      : "",
  ].filter(Boolean);
}

function buildCorrectionMerchantKey(row) {
  const merchantText = normalizeCorrectionText(row.originalMerchant || row.merchant);
  const rawMerchantText = String(row.originalMerchant || row.merchant || "").trim();
  const rawNoteText = String(row.originalNote || row.note || "").trim();
  if (!merchantText) return "";
  if (
    ["亲属A", "亲属B", "亲属C", "亲属D"].includes(rawMerchantText) &&
    (!rawNoteText || isGenericCorrectionText(rawNoteText))
  ) {
    return "";
  }
  return [merchantText, row.account || ""].filter(Boolean).join("|");
}

function isDefaultCorrectionCategory(row) {
  const category = String(row.category || "").trim();
  return !category || category === "未分类" || category.startsWith("默认一级分类");
}

function getCorrectionRules(type) {
  return type === "income"
    ? [
        { keywords: ["工资", "薪资", "发薪"], category: "收入", subcategory: "工资", weight: 6 },
        { keywords: ["奖金", "年终"], category: "收入", subcategory: "奖金", weight: 6 },
        { keywords: ["报销"], category: "收入", subcategory: "报销", weight: 6 },
        { keywords: ["退款", "退货"], category: "收入", subcategory: "退款", weight: 6 },
        { keywords: ["返现"], category: "收入", subcategory: "返现", weight: 6 },
        { keywords: ["公积金"], category: "收入", subcategory: "公积金", weight: 6 },
        { keywords: ["红包"], category: "收入", subcategory: "红包", weight: 5 },
      ]
    : [
        { keywords: ["房贷", "按揭"], category: "居家物业", subcategory: "房贷", weight: 8 },
        { keywords: ["房租"], category: "居家物业", subcategory: "房租", weight: 8 },
        { keywords: ["闪送", "达达", "跑腿", "同城急送", "配送"], category: "交流通讯", subcategory: "同城配送", weight: 9 },
        { keywords: ["水费", "电费", "电力", "国网", "燃气", "天然气"], category: "居家物业", subcategory: "水电煤气", weight: 8 },
        { keywords: ["物业"], category: "居家物业", subcategory: "物业管理", weight: 5 },
        { keywords: ["停车", "停车费", "停车场", "停车缴费"], category: "行车交通", subcategory: "停车费", weight: 9 },
        { keywords: ["地铁", "公交", "巴士"], category: "行车交通", subcategory: "公共交通", weight: 7 },
        { keywords: ["滴滴", "打车", "代驾", "网约车", "首汽约车", "首汽", "曹操出行", "t3出行"], category: "行车交通", subcategory: "打车租车", weight: 9 },
        { keywords: ["单车", "骑行", "青桔", "美团单车", "哈罗"], category: "行车交通", subcategory: "共享单车", weight: 7 },
        { keywords: ["加油"], category: "行车交通", subcategory: "加油费", weight: 7 },
        { keywords: ["高速", "etc"], category: "行车交通", subcategory: "ETC", weight: 6 },
        { keywords: ["火车", "高铁"], category: "行车交通", subcategory: "火车", weight: 7 },
        { keywords: ["飞机", "航班"], category: "行车交通", subcategory: "飞机", weight: 7 },
        { keywords: ["喜茶", "奈雪", "霸王茶姬", "茶百道", "古茗", "沪上阿姨", "coco", "一点点", "蜜雪冰城", "kumo kumo"], category: "食品酒水", subcategory: "下午茶", weight: 8 },
        { keywords: ["喜家德", "南城香", "赛百味", "麦当劳", "肯德基", "kfc", "和府捞面"], category: "食品酒水", subcategory: "早午晚餐", weight: 8 },
        { keywords: ["烤肉", "小酒馆", "餐馆", "饭店", "饭馆", "面馆", "小吃", "烧烤", "盖饭", "炒饭", "拌饭", "焖饭", "鸡饭", "盒饭", "米饭"], category: "食品酒水", subcategory: "早午晚餐", weight: 9 },
        { keywords: ["好利来"], category: "食品酒水", subcategory: "食品采购", weight: 8 },
        { keywords: ["瑞幸", "星巴克", "manner", "库迪", "幸运咖"], category: "食品酒水", subcategory: "咖啡", weight: 8 },
        { keywords: ["学校", "学校餐费"], category: "食品酒水", subcategory: "学校餐费", weight: 8 },
        { keywords: ["茅台", "白酒", "酱香型", "威士忌", "红酒", "啤酒"], category: "食品酒水", subcategory: "烟酒茶和饮料", weight: 8 },
        { keywords: ["电影", "电影院", "影城", "万达影城", "英皇电影院", "cgv", "博纳", "ume"], category: "休闲娱乐", subcategory: "看电影", weight: 9 },
        { keywords: ["咖啡"], category: "食品酒水", subcategory: "咖啡", weight: 8 },
        { keywords: ["奶茶", "下午茶"], category: "食品酒水", subcategory: "下午茶", weight: 8 },
        { keywords: ["超市", "生鲜", "采购"], category: "食品酒水", subcategory: "食品采购", weight: 7 },
        { keywords: ["晨光", "文具", "活页", "错题本", "笔记本", "水彩纸"], category: "子女教育", subcategory: "文具", weight: 8 },
        { keywords: ["初中点拨", "五年中考三年模拟", "53天天练", "同步练习", "教材全解", "荣德基"], category: "子女教育", subcategory: "书籍购买", weight: 8 },
        { keywords: ["音箱", "低音炮", "扬声器", "家庭影院", "kef"], category: "学习进修", subcategory: "数码装备", weight: 8 },
        { keywords: ["保健品", "营养补充"], category: "医疗保健", subcategory: "保健费", weight: 8 },
        { keywords: ["药", "药店"], category: "医疗保健", subcategory: "药品费", weight: 7 },
        { keywords: ["医院", "检查"], category: "医疗保健", subcategory: "检查费", weight: 7 },
        { keywords: ["挂号"], category: "医疗保健", subcategory: "挂号费", weight: 7 },
      ];
}

function hasPlateLikeToken(text) {
  return /[京沪浙苏粤鲁晋冀豫川渝辽吉黑皖鄂湘赣闽陕甘宁蒙津贵云桂琼青新藏港澳][A-Z0-9-]{4,8}/i.test(text);
}

function getCorrectionSignals(row) {
  const rawText = `${row.originalMerchant || row.merchant || ""} ${row.originalNote || row.note || ""}`;
  const text = normalizeCorrectionText(rawText);
  const hasParkingIntent = /停车|停车费|停车场|停车缴费|费|缴费|订单/i.test(rawText) || /etcp|速停车|停简单|p云停车|顺易通/i.test(rawText);
  if (
    row.type === "expense" &&
    /中国石化|中石化|石化钱包|石油分公司|加油站/i.test(rawText)
  ) {
    return [{
      sample: {
        type: row.type || "",
        category: "行车交通",
        subcategory: "加油费",
        account: row.account || "",
      },
      score: 14,
      reason: `文本里命中中石化/石化钱包语义，更倾向于 ${buildCategoryPath("行车交通", "加油费")}${row.account ? ` · ${row.account}` : ""}。`,
    }];
  }
  if (
    row.type === "expense" &&
    hasPlateLikeToken(rawText) &&
    hasParkingIntent
  ) {
    return [{
      sample: {
        type: row.type || "",
        category: "行车交通",
        subcategory: "停车费",
        account: row.account || "",
      },
      score: 12,
      reason: `文本里同时出现车牌号和收费信息，更倾向于 ${buildCategoryPath("行车交通", "停车费")}${row.account ? ` · ${row.account}` : ""}。`,
    }];
  }
  const rules = getCorrectionRules(row.type || "");
  return rules.flatMap((rule) => {
    if (
      row.type === "expense" &&
      rule.category === "休闲娱乐" &&
      rule.subcategory === "看电影" &&
      hasParkingIntent
    ) {
      return [];
    }
    const hits = rule.keywords.filter((keyword) => text.includes(normalizeCorrectionText(keyword))).length;
    if (!hits) return [];
    return [{
      sample: {
        type: row.type || "",
        category: rule.category,
        subcategory: rule.subcategory,
        account: row.account || "",
      },
      score: rule.weight * hits,
      reason: `关键词命中“${rule.keywords.filter((keyword) => text.includes(normalizeCorrectionText(keyword))).join(" / ")}”，更倾向于 ${buildCategoryPath(
        rule.category,
        rule.subcategory,
      )}${row.account ? ` · ${row.account}` : ""}。`,
    }];
  });
}

function isSpecificCurrentBetter(row, candidate) {
  const currentSubcategory = row.subcategory?.trim() || "";
  const suggestedSubcategory = candidate?.subcategory?.trim() || "";
  if (!currentSubcategory || !suggestedSubcategory) return false;
  const broadSubcategories = new Set(["公共交通", "共享单车", "打车租车", "早午晚餐", "下午茶", "食品采购", "物业管理"]);
  if (
    row.category === candidate?.category &&
    currentSubcategory !== suggestedSubcategory &&
    broadSubcategories.has(suggestedSubcategory) &&
    !broadSubcategories.has(currentSubcategory)
  ) {
    return true;
  }
  return currentSubcategory !== suggestedSubcategory && currentSubcategory.includes(suggestedSubcategory);
}

function canSuggestCategoryChange(row, suggestion) {
  if (!suggestion) return false;
  if (suggestion.sample.category === row.category) return true;
  return suggestion.reasons.some((reason) => reason.startsWith("关键词命中"));
}

function hasKeywordReason(candidate) {
  return candidate?.reasons?.some((reason) => reason.startsWith("关键词命中"));
}

export function buildLedgerCorrectionSuggestions(currentRows, historyRows) {
  const referenceMap = new Map();
  const merchantReferenceMap = new Map();
  const editedMerchantMap = new Map();

  historyRows.forEach((row) => {
    const choiceKey = buildCorrectionChoiceKey(row);
    buildCorrectionTextKeys(row).forEach((textKey) => {
      const bucket = referenceMap.get(textKey) || new Map();
      bucket.set(choiceKey, {
        count: (bucket.get(choiceKey)?.count || 0) + 1,
        sample: {
          type: row.type || "",
          category: row.category || "",
          subcategory: row.subcategory?.trim() || "",
          account: row.account || "",
        },
      });
      referenceMap.set(textKey, bucket);
    });

    const merchantKey = buildCorrectionMerchantKey(row);
    if (merchantKey) {
      const bucket = merchantReferenceMap.get(merchantKey) || new Map();
      const isEditedLedgerRow = row.source === "ledger" && row.sourceId && row.id && row.sourceId !== row.id;
      const merchantScore = isEditedLedgerRow ? 12 : 6;
      bucket.set(choiceKey, {
        count: (bucket.get(choiceKey)?.count || 0) + 1,
        score: (bucket.get(choiceKey)?.score || 0) + merchantScore,
        sample: {
          type: row.type || "",
          category: row.category || "",
          subcategory: row.subcategory?.trim() || "",
          account: row.account || "",
        },
      });
      merchantReferenceMap.set(merchantKey, bucket);

      if (isEditedLedgerRow && !isDefaultCorrectionCategory(row)) {
        const editedBucket = editedMerchantMap.get(merchantKey) || new Map();
        editedBucket.set(choiceKey, {
          count: (editedBucket.get(choiceKey)?.count || 0) + 1,
          sample: {
            type: row.type || "",
            category: row.category || "",
            subcategory: row.subcategory?.trim() || "",
            account: row.account || "",
          },
        });
        editedMerchantMap.set(merchantKey, editedBucket);
      }
    }
  });

  return currentRows
    .map((row, index) => {
      const currentKey = buildCorrectionChoiceKey(row);
      const merchantKey = buildCorrectionMerchantKey(row);
      const directMerchantSuggestion = merchantKey
        ? [...(editedMerchantMap.get(merchantKey)?.values() || [])]
            .filter(
              (item) => item.sample.type === row.type && buildCorrectionChoiceKey(item.sample) !== currentKey,
            )
            .sort((left, right) => right.count - left.count)[0]
        : null;

      if (directMerchantSuggestion) {
        return {
          suggestionId: `${row.id || "row"}-${index}`,
          suggestionKey: [
            row.sourceId || row.id || "",
            row.dateTime || "",
            currentKey,
            buildCorrectionChoiceKey(directMerchantSuggestion.sample),
          ].join("|"),
          rowKey: buildCorrectionRowKey(row),
          currentChoiceKey: currentKey,
          suggestedChoiceKey: buildCorrectionChoiceKey(directMerchantSuggestion.sample),
          id: row.sourceId || row.id,
          sourceId: row.sourceId || row.id,
          source: row.source || "ledger",
          title: row.subcategory?.trim() || row.category || "未分类",
          merchant: row.merchant || "",
          note: row.originalNote || row.note || "",
          amount: row.amount,
          dateTime: row.dateTime,
          current: {
            type: row.type || "",
            category: row.category || "",
            subcategory: row.subcategory?.trim() || "",
            account: row.account || "",
          },
          suggested: directMerchantSuggestion.sample,
          reason: `同商家已有 ${directMerchantSuggestion.count} 笔被你改为 ${buildCategoryPath(
            directMerchantSuggestion.sample.category,
            directMerchantSuggestion.sample.subcategory,
          )}${directMerchantSuggestion.sample.account ? ` · ${directMerchantSuggestion.sample.account}` : ""}。`,
        };
      }

      const candidateScores = new Map();
      const currentSample = {
        type: row.type || "",
        category: row.category || "",
        subcategory: row.subcategory?.trim() || "",
        account: row.account || "",
      };
      candidateScores.set(currentKey, {
        sample: currentSample,
        score: 0,
        reasons: [],
      });

      const signals = getCorrectionSignals(row);
      const nonCurrentSignalKeys = new Set(
        signals
          .filter((signal) => buildCorrectionChoiceKey(signal.sample) !== currentKey)
          .map((signal) => buildCorrectionChoiceKey(signal.sample)),
      );

      signals.forEach((signal) => {
        const key = buildCorrectionChoiceKey(signal.sample);
        const current = candidateScores.get(key) || { sample: signal.sample, score: 0, reasons: [] };
        current.score += signal.score;
        current.reasons.push(signal.reason);
        candidateScores.set(key, current);
      });

      buildCorrectionTextKeys(row)
        .flatMap((textKey) => {
          const bucket = referenceMap.get(textKey);
          if (!bucket) return [];
          return [...bucket.values()]
            .filter((item) => item.sample.type === row.type)
            .map((item) => ({ ...item, textKey }));
        })
        .filter((item, itemIndex, list) =>
          list.findIndex((candidate) => buildCorrectionChoiceKey(candidate.sample) === buildCorrectionChoiceKey(item.sample)) === itemIndex,
        )
        .forEach((item) => {
          const key = buildCorrectionChoiceKey(item.sample);
          if (nonCurrentSignalKeys.size && key === currentKey) return;
          const current = candidateScores.get(key) || { sample: item.sample, score: 0, reasons: [] };
          current.score += Math.min(4, item.count);
          current.reasons.push(`历史中相近描述有 ${item.count} 次归为 ${buildCategoryPath(item.sample.category, item.sample.subcategory)}。`);
          candidateScores.set(key, current);
        });

      if (merchantKey) {
        const bucket = merchantReferenceMap.get(merchantKey);
        if (bucket) {
          [...bucket.values()]
            .filter((item) => item.sample.type === row.type)
            .forEach((item) => {
              const key = buildCorrectionChoiceKey(item.sample);
              if (nonCurrentSignalKeys.size && key === currentKey) return;
              const current = candidateScores.get(key) || { sample: item.sample, score: 0, reasons: [] };
              current.score += item.score || Math.min(6, item.count * 6);
              current.reasons.push(`同商家历史有 ${item.count} 次归为 ${buildCategoryPath(item.sample.category, item.sample.subcategory)}。`);
              candidateScores.set(key, current);
            });
        }
      }

      const currentCandidate = candidateScores.get(currentKey) || { sample: currentSample, score: 0, reasons: [] };
      const ranked = [...candidateScores.entries()]
        .filter(([key]) => key !== currentKey)
        .map(([key, value]) => ({ key, ...value }))
        .sort((left, right) => right.score - left.score);

      const suggestion = ranked[0];
      if (!suggestion || suggestion.score < 4) return null;
      if (suggestion.score <= currentCandidate.score + 1) return null;
      if (hasKeywordReason(currentCandidate) && !hasKeywordReason(suggestion)) return null;
      if (isSpecificCurrentBetter(row, suggestion.sample)) return null;
      if (!canSuggestCategoryChange(row, suggestion)) return null;

      return {
        suggestionId: `${row.id || "row"}-${index}`,
        suggestionKey: [
          row.sourceId || row.id || "",
          row.dateTime || "",
          currentKey,
          suggestion.key,
        ].join("|"),
        rowKey: buildCorrectionRowKey(row),
        currentChoiceKey: currentKey,
        suggestedChoiceKey: suggestion.key,
        id: row.sourceId || row.id,
        sourceId: row.sourceId || row.id,
        source: row.source || "ledger",
        title: row.subcategory?.trim() || row.category || "未分类",
        merchant: row.merchant || "",
        note: row.originalNote || row.note || "",
        amount: row.amount,
        dateTime: row.dateTime,
        current: {
          type: row.type || "",
          category: row.category || "",
          subcategory: row.subcategory?.trim() || "",
          account: row.account || "",
        },
        suggested: suggestion.sample,
        reason: suggestion.reasons[0] || `系统综合关键词和历史归类后，更倾向于 ${buildCategoryPath(
          suggestion.sample.category,
          suggestion.sample.subcategory,
        )}${suggestion.sample.account ? ` · ${suggestion.sample.account}` : ""}。`,
      };
    })
    .filter(Boolean);
}

function buildCategoryPath(category, subcategory) {
  const resolvedCategory = category || "未分类";
  const resolvedSubcategory = subcategory?.trim();
  return resolvedSubcategory ? `${resolvedCategory} / ${resolvedSubcategory}` : resolvedCategory;
}

function buildCategoryOptionsByType(rows) {
  const flows = {
    expense: { recentCategoryOptions: [], groupedCategoryOptions: [] },
    income: { recentCategoryOptions: [], groupedCategoryOptions: [] },
  };

  ["expense", "income"].forEach((type) => {
    const groupedCategoryOptions = new Map();
    const recentCategoryOptions = [];
    const recentSeen = new Set();
    const typedRows = rows
      .filter((row) => row.type === type)
      .sort((left, right) => String(right.dateTime).localeCompare(String(left.dateTime)));

    typedRows.forEach((row) => {
        const category = row.category || "未分类";
        const subcategory = row.subcategory?.trim() || "";
        const path = buildCategoryPath(category, subcategory);
        const group =
          groupedCategoryOptions.get(category) || {
            group: category,
            totalCount: 0,
            options: new Map(),
          };

        group.totalCount += 1;
        const currentOption = group.options.get(path) || { category, subcategory, path, count: 0 };
        currentOption.count += 1;
        group.options.set(path, currentOption);
        groupedCategoryOptions.set(category, group);

        if (!recentSeen.has(path) && recentCategoryOptions.length < 8) {
          recentSeen.add(path);
          recentCategoryOptions.push({ category, subcategory, path });
        }
      });

    const grouped = [...groupedCategoryOptions.values()]
      .sort((left, right) => {
        const defaultBiasLeft = left.group.startsWith("默认一级分类") ? 1 : 0;
        const defaultBiasRight = right.group.startsWith("默认一级分类") ? 1 : 0;
        if (defaultBiasLeft !== defaultBiasRight) return defaultBiasLeft - defaultBiasRight;
        return right.totalCount - left.totalCount;
      })
      .map((group) => ({
        group: group.group,
        options: [...group.options.values()]
          .sort((left, right) => {
            if (left.category.startsWith("默认一级分类") !== right.category.startsWith("默认一级分类")) {
              return left.category.startsWith("默认一级分类") ? 1 : -1;
            }
            return right.count - left.count;
          })
          .map(({ count, ...item }) => item),
      }));

    flows[type] = {
      recentCategoryOptions,
      groupedCategoryOptions: grouped,
    };
  });

  return flows;
}

function buildCaptureOptions(historyRows, currentRows) {
  const merchants = uniqueOptions(historyRows.map((row) => row.merchant), Number.POSITIVE_INFINITY);
  const accounts = uniqueOptions(historyRows.map((row) => row.account));
  const categoriesByType = buildCategoryOptionsByType(historyRows);

  const latestRow = [...currentRows]
    .sort((left, right) => String(right.dateTime).localeCompare(String(left.dateTime)))[0];
  const latestCategory = latestRow?.category || "";
  const latestSubcategory = latestRow?.subcategory?.trim() || "";

  return {
    merchants,
    accounts,
      categoriesByType,
      draft: {
        type: latestRow?.type || "expense",
      amount: latestRow
        ? Math.abs(Number(String(latestRow.amount).replace(/,/g, ""))).toLocaleString("zh-CN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : "",
        merchant: latestRow?.merchant || latestRow?.subcategory?.trim() || latestRow?.category || "",
        account: latestRow?.account || accounts[0] || "",
      financialAccount: latestRow?.financialAccount || "",
      category: latestCategory,
      subcategory: latestSubcategory,
      categoryPath: buildCategoryPath(latestCategory, latestSubcategory),
      datetime: toDatetimeLocalValue(latestRow?.dateTime || ""),
      autoBookkeepingEnabled: false,
      autoBookkeepingCycle: "daily",
      autoBookkeepingTime: "09:00",
    },
  };
}

function getPeriodLabel(range, periodKey) {
  if (range === "all") return "全部账本";
  if (range === "year") return `${periodKey}年`;
  const month = Number(periodKey.slice(5, 7));
  return `${periodKey} · ${month}月`;
}

function getPeriods(range, monthKeys) {
  if (range === "all") {
    return [{ key: "all", label: "全部账本" }];
  }
  if (range === "year") {
    return [...new Set(monthKeys.map((key) => key.slice(0, 4)))]
      .reverse()
      .map((year) => ({
        key: year,
        label: `${year}年`,
      }));
  }
  return [...monthKeys].reverse().map((key) => ({
    key,
    label: key,
  }));
}

function getRowsForRange(monthLedger, range, periodKey) {
  if (range === "all") {
    return sortKeys(Object.keys(monthLedger)).flatMap((key) => monthLedger[key] || []);
  }
  if (range === "year") {
    return sortKeys(Object.keys(monthLedger))
      .filter((key) => key.startsWith(periodKey))
      .flatMap((key) => monthLedger[key] || []);
  }
  return monthLedger[periodKey] || [];
}

function annotateLedgerRows(rows) {
  return rows.map((row) => ({
    ...row,
    id: buildLedgerEntryId(row),
    sourceId: row.sourceId || row.id || buildLedgerEntryId(row),
    source: row.source || "ledger",
  }));
}

function getAggregateForRange(source, range, periodKey, aggregateBuilder) {
  const keys = sortKeys(Object.keys(source));
  if (range === "all") {
    return aggregateBuilder(keys.map((key) => source[key]));
  }
  if (range === "year") {
    return aggregateBuilder(keys.filter((key) => key.startsWith(periodKey)).map((key) => source[key]));
  }
  return source[periodKey] || aggregateBuilder([]);
}

function buildSnapshotData(monthLedger) {
  const monthKeys = sortKeys(Object.keys(monthLedger || {}));
  const monthCategories = {};
  const incomeCategories = {};
  monthKeys.forEach((key) => {
    const rows = monthLedger[key] || [];
    monthCategories[key] = buildAggregateFromRows(rows, "expense");
    incomeCategories[key] = buildAggregateFromRows(rows, "income");
  });
  return {
    monthLedger,
    monthCategories,
    incomeCategories,
    monthKeys,
    latestMonth: monthKeys[monthKeys.length - 1] || "",
  };
}

function parseLedgerPayload(rawText) {
  const text = String(rawText || "").trim();
  const prefix = "window.__MONTH_LEDGER__ =";
  const bodyText = text.startsWith(prefix) ? text.slice(prefix.length).trim() : text;
  const jsonText = bodyText
    .replace(/;\s*\/\/#\s*sourceMappingURL=.*$/s, "")
    .replace(/;\s*$/, "")
    .trim();
  const payload = JSON.parse(jsonText);
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid local accounting ledger payload");
  }
  return payload;
}

export async function loadAccountingData() {
  const response = await fetch(LEDGER_ASSET_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to load local accounting ledger: ${response.status}`);
  }
  const rawText = await response.text();
  return buildSnapshotData(parseLedgerPayload(rawText));
}

export function buildAccountingSnapshot(data, range, periodKey, categoryFlow) {
  const resolvedPeriodKey = range === "all" ? "all" : periodKey;
  const rows = annotateLedgerRows(getRowsForRange(data.monthLedger, range, resolvedPeriodKey));
  const historyRows = annotateLedgerRows(sortKeys(Object.keys(data.monthLedger)).flatMap((key) => data.monthLedger[key] || []));
  const expenseAggregate = buildAggregateFromRows(rows, "expense");
  const incomeAggregate = buildAggregateFromRows(rows, "income");

  const fixedBills = getFixedBills(rows);
  const fixedExpense = fixedBills.reduce((sum, item) => sum + Number(String(item.amount).replace(/,/g, "")), 0);
  const categoryAggregate = categoryFlow === "income" ? incomeAggregate : expenseAggregate;

  return {
    title: range === "all" ? "全部账本" : range === "year" ? `${resolvedPeriodKey}年账单` : `${Number(resolvedPeriodKey.slice(5, 7))}月账单`,
    periodLabel: getPeriodLabel(range, resolvedPeriodKey),
    summaryLabel: range === "month" ? "本月结余" : range === "year" ? "本年结余" : "累计结余",
    summary: {
      balance: formatSignedAmount((incomeAggregate.total || 0) - (expenseAggregate.total || 0)),
      income: formatCompactAmount(incomeAggregate.total || 0),
      expense: formatCompactAmount(expenseAggregate.total || 0),
      fixedExpense: formatCompactAmount(fixedExpense),
    },
    periods: getPeriods(range, data.monthKeys),
    fixedBills,
    dailySpend: getTopExpenseCategories(expenseAggregate, 4),
    channels: getChannelBreakdown(rows),
    trendConfig: buildTrendConfig(data.monthCategories, resolvedPeriodKey, range),
    categoryConfig: {
      amount: buildCategoryConfig(categoryAggregate, "amount", categoryFlow),
      count: buildCategoryConfig(categoryAggregate, "count", categoryFlow),
    },
    incomeSources: (incomeAggregate.amount || []).slice(0, 4).map((item) => ({
      title: item.category,
      amount: formatCompactAmount(item.amount),
    })),
    ledgerItems: buildLedgerGroups(rows),
    currentRows: rows,
    historyRows,
    capturePreview: buildCapturePreview(rows),
    captureOptions: buildCaptureOptions(historyRows, rows),
  };
}
