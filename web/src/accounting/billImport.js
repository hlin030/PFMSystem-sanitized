function createImportId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `import-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeText(value) {
  return String(value || "").replace(/\s+/g, "").toLowerCase();
}

function normalizeMerchantName(value) {
  let text = String(value || "").trim();
  text = text.replace(/（快递电商）订单$/, "");
  text = text.replace(/[（(]?[订單]单详情[）)]?$/, "");
  text = text.replace(/-订单编号\d+$/, "");
  text = text.replace(/\s*订单$/, "");
  text = text.replace(/\s*代金券$/, "");
  text = text.replace(/[（(][^()（）]*[）)]/g, "");
  text = text.split(/[·•]/, 1)[0];
  text = text.replace(/(单人餐|双人餐|多人餐|套餐|午餐|晚餐|早餐|简餐|减脂餐)$/, "");
  text = text.replace(/\s+/g, " ").trim().replace(/^[ -]+|[ -]+$/g, "");
  if (/wagas|沃歌斯/i.test(text)) {
    return "Wagas";
  }
  return text;
}

function shouldSkipMeituanRow(merchant, note) {
  const text = `${merchant} ${note}`;
  return text.includes("月付") && (text.includes("还款") || text.includes("账单"));
}

function normalizeAmount(value) {
  const text = String(value || "").replace(/,/g, "").trim();
  const match = text.match(/[+-]?\d+(?:\.\d+)?/);
  if (!match) return 0;
  return Number(match[0]);
}

function parseDatetimeText(value) {
  const text = String(value || "").trim().replace(/\//g, "-");
  if (!text) return "";
  const parsed = new Date(text.replace(" ", "T"));
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const day = String(parsed.getDate()).padStart(2, "0");
    const hour = String(parsed.getHours()).padStart(2, "0");
    const minute = String(parsed.getMinutes()).padStart(2, "0");
    const second = String(parsed.getSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return `${text} 00:00:00`;
  }
  return text;
}

function findHeaderIndex(values, aliases) {
  const normalizedValues = values.map((value) => String(value || "").trim());
  for (const alias of aliases) {
    const index = normalizedValues.findIndex((value) => value === alias);
    if (index >= 0) return index;
  }
  for (const alias of aliases) {
    const index = normalizedValues.findIndex((value) => value.includes(alias));
    if (index >= 0) return index;
  }
  return null;
}

function guessAccount(paymentText, source) {
  const text = normalizeText(paymentText);
  if (text.includes("微信")) return "微信支付";
  if (text.includes("支付宝")) return "支付宝";
  if (text.includes("云闪付")) return "云闪付";
  if (source === "jd") return "京东支付";
  return String(paymentText || "").trim() ? "美团支付" : "未填写账户";
}

function guessFinancialAccount(paymentText, source) {
  const text = String(paymentText || "").trim();
  const normalized = normalizeText(text);
  if (!text) return "";
  if (normalized.includes("微信") || normalized.includes("支付宝") || normalized.includes("云闪付")) {
    return "";
  }
  if (source === "jd" && (normalized === "余额" || normalized === "京东余额")) {
    return "京东余额";
  }
  if (source === "jd" && (normalized === "白条" || normalized === "京东白条")) {
    return "京东白条";
  }
  return text;
}

function isDefaultCategory(row) {
  const category = String(row?.category || "");
  return !category || category.startsWith("默认一级分类");
}

function guessChoiceFromHistory(merchant, note, rows) {
  const merchantKey = normalizeText(merchant);
  const noteKey = normalizeText(note);
  const buckets = new Map();
  rows.forEach((row) => {
    const rowMerchantKey = row._merchantKey || "";
    const sameMerchant =
      merchantKey &&
      rowMerchantKey &&
      (merchantKey.includes(rowMerchantKey) || rowMerchantKey.includes(merchantKey));
    const rowNoteKey = row._noteKey || "";
    const sameNote =
      noteKey &&
      rowNoteKey &&
      (noteKey.includes(rowNoteKey) || rowNoteKey.includes(noteKey));
    if (!sameMerchant && !sameNote) return;
    const key = JSON.stringify([
      String(row.account || ""),
      String(row.category || ""),
      String(row.subcategory || ""),
    ]);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  });
  if (!buckets.size) {
    return { account: "", category: "", subcategory: "" };
  }
  const [account, category, subcategory] = JSON.parse(
    [...buckets.entries()].sort((left, right) => right[1] - left[1])[0][0],
  );
  return { account, category, subcategory };
}

function guessMeituanCategoryOverride(merchant, note, rowType) {
  if (rowType !== "expense") {
    return { category: "", subcategory: "" };
  }
  const text = `${merchant} ${note}`;
  const foodKeywords = [
    "示例餐厅",
    "示例自助",
    "示例小馆",
    "示例烤肉",
    "示例料理",
    "示例快餐",
  ];
  if (foodKeywords.some((keyword) => text.includes(keyword))) {
    return { category: "食品酒水", subcategory: "早午晚餐" };
  }
  if (/(餐|饭|面|粉|粥|锅|烤|烧烤|火锅|小馆|餐厅|食堂|快餐|自助|料理|盖码饭|酸菜鱼|比萨|披萨|汉堡|炸鸡|轻食|米线|麻辣烫|小吃|铜锅|顺峰|赛百味|wagas|沃歌斯)/i.test(text)) {
    return { category: "食品酒水", subcategory: "早午晚餐" };
  }
  if (text.includes("111医药馆")) {
    return { category: "医疗保健", subcategory: "药品费" };
  }
  if (text.includes("美团骑行")) {
    return { category: "行车交通", subcategory: "共享单车" };
  }
  return { category: "", subcategory: "" };
}

function guessWechatCategoryOverride(tradeType, merchant, note, rowType) {
  const tradeText = String(tradeType || "").trim();
  if (tradeText.includes("亲属卡交易-退款")) {
    return { category: "默认一级分类-收入", subcategory: "亲属卡交易-退款" };
  }
  if (tradeText.includes("红包")) {
    return rowType === "income"
      ? { category: "其他收入", subcategory: "微信红包" }
      : { category: "人情往来", subcategory: "微信红包" };
  }
  return guessMeituanCategoryOverride(merchant, note, rowType);
}

function describeExistingRow(row) {
  const parts = [row.merchant || "", row.account || "", row.category || ""];
  const subcategory = String(row.subcategory || "").trim();
  if (subcategory) {
    parts.push(subcategory);
  }
  return parts.filter(Boolean).join(" · ");
}

function buildExistingRowsContext(existingRows) {
  const historyRowsByType = { income: [], expense: [] };
  const rowsByAmount = new Map();
  existingRows.forEach((row) => {
    const rowDt = parseDatetimeText(row.dateTime || "");
    const parsedTime = rowDt ? new Date(rowDt.replace(" ", "T")) : null;
    const amountAbs = Math.round(Math.abs(normalizeAmount(row.amount || "0")) * 100) / 100;
    const enriched = {
      ...row,
      _merchantKey: normalizeText(row.merchant || ""),
      _noteKey: normalizeText(row.note || ""),
      _textKey: normalizeText(`${row.merchant || ""} ${row.note || ""}`),
      _parsedTime: parsedTime && !Number.isNaN(parsedTime.getTime()) ? parsedTime : null,
      _amountAbs: amountAbs,
    };
    const list = rowsByAmount.get(amountAbs) || [];
    list.push(enriched);
    rowsByAmount.set(amountAbs, list);
    if ((row.type === "income" || row.type === "expense") && !isDefaultCategory(row)) {
      historyRowsByType[row.type].push(enriched);
    }
  });
  return {
    rowsByAmount,
    historyRowsByType,
  };
}

function matchDuplicate(importRow, candidateRows) {
  const importDt = parseDatetimeText(importRow.datetime);
  if (!importDt) return ["new", "", ""];
  const importedTime = new Date(importDt.replace(" ", "T"));
  if (Number.isNaN(importedTime.getTime())) return ["new", "", ""];
  const importedText = normalizeText(`${importRow.merchant} ${importRow.note}`);

  let best = null;
  candidateRows.forEach((row) => {
    const rowTime = row._parsedTime;
    if (!rowTime) return;
    const minuteGap = Math.abs(rowTime.getTime() - importedTime.getTime()) / 60000;
    if (minuteGap > 720) return;
    const rowText = row._textKey || "";
    const textMatch =
      importedText &&
      rowText &&
      (rowText.includes(importedText) ||
        importedText.includes(rowText) ||
        importedText.split("·").some((token) => token && rowText.includes(token)));
    let score = 3;
    if (minuteGap <= 10) {
      score += 4;
    } else if (minuteGap <= 60) {
      score += 2;
    }
    if (textMatch) score += 4;
    if (importRow.account && row.account === importRow.account) score += 1;
    if (!best || score > best.score) {
      best = { score, row };
    }
  });

  if (!best) return ["new", "", ""];
  if (best.score >= 8) {
    return ["duplicate", "与现有微信/支付宝/云闪付流水高度重合，疑似重复入账。", describeExistingRow(best.row)];
  }
  if (best.score >= 5) {
    return ["suspected_duplicate", "金额和时间接近现有流水，建议先核对后再导入。", describeExistingRow(best.row)];
  }
  return ["new", "", ""];
}

function mapMeituanRows(rows) {
  const aliases = {
    datetime: ["交易成功时间", "交易时间", "支付时间", "入账时间", "交易创建时间", "下单时间", "时间"],
    amount: ["实付金额", "支付金额", "金额", "交易金额", "收/支金额", "订单金额"],
    merchant: ["商户名称", "商家名称", "交易对方", "店铺名称", "商品名称", "订单名称", "订单标题", "商户"],
    flow: ["收/支"],
    payment: ["支付方式", "支付渠道", "付款方式", "支付账户", "支付工具", "收/付款方式", "账户信息", "付款账户", "扣款账户", "扣款方式"],
    note: ["备注"],
    transactionNo: ["交易单号", "订单号", "订单编号", "流水号"],
  };

  let headerIndex = -1;
  let headerMap = {};
  rows.slice(0, 40).some((row, rowIndex) => {
    const values = row.map((cell) => String(cell || "").trim());
    const currentMap = {};
    Object.entries(aliases).forEach(([key, names]) => {
      const index = findHeaderIndex(values, names);
      if (index !== null) {
        currentMap[key] = index;
      }
    });
    if (currentMap.datetime !== undefined && currentMap.amount !== undefined && currentMap.merchant !== undefined) {
      headerIndex = rowIndex;
      headerMap = currentMap;
      return true;
    }
    return false;
  });

  if (headerIndex < 0) {
    throw new Error("未识别到美团账单表头，请确认导出的是美团账单明细。");
  }

  return rows.slice(headerIndex + 1).flatMap((row) => {
    const values = row.map((cell) => String(cell || "").trim());
    const merchant = headerMap.merchant < values.length ? values[headerMap.merchant].trim() : "";
    const amount = headerMap.amount < values.length ? values[headerMap.amount].trim() : "";
    const dateText = headerMap.datetime < values.length ? values[headerMap.datetime].trim() : "";
    if (!merchant || !amount || !dateText) {
      return [];
    }
    const payment = headerMap.payment !== undefined && headerMap.payment < values.length ? values[headerMap.payment].trim() : "";
    const flow = headerMap.flow !== undefined && headerMap.flow < values.length ? values[headerMap.flow].trim() : "";
    const note = headerMap.note !== undefined && headerMap.note < values.length ? values[headerMap.note].trim() : "";
    const transactionNo =
      headerMap.transactionNo !== undefined && headerMap.transactionNo < values.length
        ? values[headerMap.transactionNo].trim().replace(/^\t+|\t+$/g, "")
        : "";
    if (shouldSkipMeituanRow(merchant, note)) {
      return [];
    }
    return [{
      datetime: parseDatetimeText(dateText),
      amount,
      merchant: normalizeMerchantName(merchant),
      flow,
      payment,
      note: note === "/" ? "" : note,
      transactionNo,
    }];
  });
}

function mapWechatRows(rows) {
  const expectedHeaders = [
    "交易时间",
    "交易类型",
    "交易对方",
    "商品",
    "收/支",
    "金额(元)",
    "支付方式",
    "当前状态",
    "交易单号",
    "商户单号",
    "备注",
  ];

  const headerIndex = rows.slice(0, 40).findIndex((row) => {
    const values = row.map((cell) => String(cell || "").trim());
    return expectedHeaders.every((header, index) => values[index] === header);
  });

  if (headerIndex < 0) {
    throw new Error("未识别到微信账单表头，请确认导出的是微信支付账单明细。");
  }

  return rows.slice(headerIndex + 1).flatMap((row) => {
    const values = row.map((cell) => String(cell || "").trim());
    if (values.length < 11) return [];
    const [dateText, tradeType, counterpart, product, flow, amount, payment, status, transactionNo, merchantNo, remark] = values;
    if (!dateText || !tradeType) return [];
    if (flow !== "收入" && flow !== "支出") return [];
    const merchant = counterpart === "/" ? "" : counterpart;
    const noteParts = [];
    if (product && product !== "/") noteParts.push(product);
    if (remark && remark !== "/") noteParts.push(remark);
    if (merchantNo && merchantNo !== "/") noteParts.push(`商户单号:${merchantNo}`);
    return [{
      datetime: parseDatetimeText(dateText),
      amount,
      merchant,
      flow,
      payment: "微信支付",
      financialAccount: payment === "/" ? "" : payment,
      note: noteParts.join("；"),
      transactionNo: transactionNo === "/" ? "" : transactionNo,
      tradeType,
    }];
  });
}

async function readWorkbookRows(file) {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
}

async function readCsvRows(file) {
  const buffer = await file.arrayBuffer();
  const encodings = ["utf-8", "gb18030"];
  for (const encoding of encodings) {
    try {
      const text = new TextDecoder(encoding).decode(buffer);
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(text, { type: "string", raw: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
    } catch {}
  }
  throw new Error("CSV 账单解析失败。");
}

async function extractRows(file, source) {
  const lowerName = String(file?.name || "").toLowerCase();
  if (source !== "wechat" && lowerName.endsWith(".csv")) {
    const rows = await readCsvRows(file);
    return mapMeituanRows(rows);
  }
  const rows = await readWorkbookRows(file);
  return source === "wechat" ? mapWechatRows(rows) : mapMeituanRows(rows);
}

export async function buildLocalImportPreview(file, source, existingRows) {
  const importedRows = await extractRows(file, source);
  const existingContext = buildExistingRowsContext(existingRows);
  const importableRows =
    source === "jd" ? importedRows.filter((row) => row.flow === "收入" || row.flow === "支出") : importedRows;
  const items = importableRows.map((row) => {
    const amountValue = normalizeAmount(row.amount);
    const amountAbs = Math.round(Math.abs(amountValue) * 100) / 100;
    const rowType =
      source === "wechat"
        ? row.flow === "收入"
          ? "income"
          : "expense"
        : row.flow === "收入"
          ? "income"
          : row.flow === "支出"
            ? "expense"
            : amountValue > 0 || row.merchant.includes("退款") || row.note.includes("退款")
              ? "income"
              : "expense";
    let historyChoice = guessChoiceFromHistory(
      row.merchant,
      row.note,
      existingContext.historyRowsByType[rowType] || [],
    );
    if (!historyChoice.category) {
      historyChoice =
        source === "wechat"
          ? guessWechatCategoryOverride(row.tradeType || "", row.merchant, row.note, rowType)
          : guessMeituanCategoryOverride(row.merchant, row.note, rowType);
    }
    const account = source === "wechat" ? row.payment || "微信支付" : guessAccount(row.payment, source);
    const financialAccount = source === "wechat" ? row.financialAccount || "" : guessFinancialAccount(row.payment, source);
    const [duplicateStatus, duplicateReason, matchedRow] = matchDuplicate(
      {
        datetime: row.datetime,
        merchant: row.merchant,
        note: row.note,
        account,
      },
      existingContext.rowsByAmount.get(amountAbs) || [],
    );
    return {
      import_id: createImportId(),
      type: rowType,
      amount: Math.abs(amountValue).toFixed(2),
      merchant: row.merchant,
      account,
      financialAccount,
      category: historyChoice.category,
      subcategory: historyChoice.subcategory,
      transactionNo: row.transactionNo || "",
      note: row.note,
      datetime: row.datetime.replace(" ", "T").slice(0, 16),
      source: source === "wechat" ? "微信账单" : source === "jd" ? "京东账单" : "美团账单",
      duplicate_status: duplicateStatus,
      duplicate_reason: duplicateReason,
      matched_row: matchedRow,
    };
  });

  return {
    items,
    total_count: items.length,
    new_count: items.filter((item) => item.duplicate_status === "new").length,
    duplicate_count: items.filter((item) => item.duplicate_status !== "new").length,
  };
}
