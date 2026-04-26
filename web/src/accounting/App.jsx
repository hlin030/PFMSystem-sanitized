import { startTransition, useDeferredValue, useEffect, useRef, useState } from "react";
import { themeOptions, views } from "./data";
import { CaptureView, CategoriesView, LedgerBatchEditSheet, LedgerEditSheet, LedgerView, MyView, OverviewView, ScopeControls, ViewTabs } from "./components";
import { buildAccountingSnapshot, buildLedgerCorrectionSuggestions, buildLedgerEntryId, buildLedgerGroups, loadAccountingData } from "./realData";
import { loadAccountingLocalState, writeLocalLedgerOverrides, writeLocalManualEntries } from "./localStore";
import { buildLocalImportPreview } from "./billImport";
import { downloadBackupFromOnedrive, initializeOnedriveAuth, loginToOnedrive, logoutFromOnedrive, uploadBackupToOnedrive } from "./onedriveSync";

const MEITUAN_IMPORT_PREVIEW_PAGE_SIZE = 8;
const ACCOUNTING_LOCAL_BACKUP_VERSION = 1;
const ACCOUNTING_SCOPE_STORAGE_KEY = "accounting-scope-selection";
const ACCOUNTING_CORRECTION_IGNORE_STORAGE_KEY = "accounting-correction-ignore-v5";
const ACCOUNTING_CORRECTION_ACCEPT_STORAGE_KEY = "accounting-correction-accept-v5";
const ACCOUNTING_RECENT_CATEGORY_STORAGE_KEY = "accounting-recent-categories-v1";
const ACCOUNTING_CUSTOM_CATEGORY_STORAGE_KEY = "accounting-custom-categories-v1";
const ACCOUNTING_THEME_STORAGE_KEY = "accounting-theme-v1";
const ACCOUNTING_SYNC_PROVIDER_STORAGE_KEY = "accounting-sync-provider-v1";
const ACCOUNTING_SNAPSHOT_CACHE_STORAGE_KEY = "accounting-snapshot-cache-v1";
const ACCOUNTING_MANUAL_ENTRIES_CACHE_STORAGE_KEY = "accounting-manual-entries-cache-v1";
const ACCOUNTING_LEDGER_OVERRIDES_CACHE_STORAGE_KEY = "accounting-ledger-overrides-cache-v1";
const ACCOUNTING_ONEDRIVE_LAST_EXPORT_STORAGE_KEY = "accounting-onedrive-last-export-v1";
const JD_LATEST_IMPORT_MIGRATION_COUNT = 37;

const BILL_IMPORT_SOURCE_META = {
  meituan: {
    title: "导入美团账单",
    buttonLabel: "选择美团账单",
    accept: ".xlsx,.xlsm,.xls,.csv",
    defaultMessage: "iPhone 可直接从“文件”里选择美团导出的 Excel。",
    successLabel: "美团流水",
  },
  wechat: {
    title: "导入微信账单",
    buttonLabel: "选择微信账单",
    accept: ".xlsx,.xlsm",
    defaultMessage: "iPhone 可直接从“文件”里选择微信支付导出的账单。",
    successLabel: "微信流水",
  },
  jd: {
    title: "导入京东账单",
    buttonLabel: "选择京东账单",
    accept: ".xlsx,.xlsm,.xls,.csv",
    defaultMessage: "iPhone 可直接从“文件”里选择京东导出的账单。",
    successLabel: "京东流水",
  },
};

function setTabState(setter, value) {
  startTransition(() => {
    setter(value);
  });
}

function readStoredTheme() {
  if (typeof window === "undefined") return "default";
  return window.localStorage.getItem(ACCOUNTING_THEME_STORAGE_KEY) || "default";
}

function readStoredSyncProvider() {
  if (typeof window === "undefined") return "local";
  const value = window.localStorage.getItem(ACCOUNTING_SYNC_PROVIDER_STORAGE_KEY) || "local";
  return value === "onedrive" ? "onedrive" : "local";
}

function readCachedJson(storageKey, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeCachedJson(storageKey, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {}
}

function readStoredOnedriveExportAt() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(ACCOUNTING_ONEDRIVE_LAST_EXPORT_STORAGE_KEY) || "";
}

function writeStoredOnedriveExportAt(value) {
  if (typeof window === "undefined" || !value) return;
  window.localStorage.setItem(ACCOUNTING_ONEDRIVE_LAST_EXPORT_STORAGE_KEY, value);
}

function formatTrendPoints(values) {
  const xPositions = [28, 78, 128, 178, 228, 278];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);

  const yForValue = (value) => {
    const top = 36;
    const bottom = 120;
    return bottom - ((value - min) / span) * (bottom - top);
  };

  return values.map((value, index) => ({
    x: xPositions[index],
    y: Number(yForValue(value).toFixed(1)),
  }));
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

function summarizeLedgerRows(rows) {
  let income = 0;
  let expense = 0;
  rows.forEach((row) => {
    const amount = Math.abs(Number(String(row.amount || 0).replace(/,/g, "")) || 0);
    if (row.type === "income") {
      income += amount;
      return;
    }
    expense += amount;
  });
  return {
    balance: formatSignedAmount(income - expense),
    income: formatCompactAmount(income),
    expense: formatCompactAmount(expense),
  };
}

function toDateTimeString(value) {
  return value ? `${value.replace("T", " ")}:00` : "";
}

function toDatetimeLocalValue(value) {
  if (!value) return "";
  const [datePart, timePart = "00:00:00"] = value.split(" ");
  return `${datePart}T${timePart.slice(0, 5)}`;
}

function toSignedAmountString(amount, type) {
  const numeric = Number(String(amount).replace(/[^\d.]/g, "")) || 0;
  const sign = type === "income" ? "+" : "-";
  return `${sign}${numeric.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function toUnsignedAmountString(amount) {
  return String(amount).replace(/[^\d.+-]/g, "");
}

function formatOnedriveSyncTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value).replace("T", " ").slice(0, 16);
  }
  return date
    .toLocaleString("zh-CN", {
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(/\//g, "-");
}

function createLocalEntryId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeLocalManualEntry(entry, fallbackId = createLocalEntryId()) {
  return normalizeJdManualEntry({
    id: String(entry?.id || fallbackId),
    type: String(entry?.type || "expense"),
    amount: String(entry?.amount || ""),
    merchant: String(entry?.merchant || ""),
    account: String(entry?.account || ""),
    financialAccount: String(entry?.financialAccount || ""),
    category: String(entry?.category || ""),
    subcategory: String(entry?.subcategory || ""),
    transactionNo: String(entry?.transactionNo || ""),
    note: String(entry?.note || ""),
    datetime: String(entry?.datetime || ""),
    savedAt: String(entry?.savedAt || ""),
    scope: String(entry?.scope || ""),
    templateOnly: Boolean(entry?.templateOnly),
    autoBookkeepingEnabled: Boolean(entry?.autoBookkeepingEnabled),
    autoBookkeepingCycle: String(entry?.autoBookkeepingCycle || ""),
    autoBookkeepingTime: String(entry?.autoBookkeepingTime || ""),
    autoBookkeepingUntil: String(entry?.autoBookkeepingUntil || ""),
  });
}

function normalizeJdFinancialAccount(value) {
  const text = String(value || "").trim();
  const normalized = text.replace(/\s+/g, "").toLowerCase();
  if (normalized === "京东支付") return "";
  if (normalized === "余额" || normalized === "京东余额") return "京东余额";
  if (normalized === "白条" || normalized === "京东白条") return "京东白条";
  return text;
}

function applyJdPaymentRule(entry) {
  const account = String(entry.account || "").trim();
  const financialAccount = String(entry.financialAccount || "").trim();
  const paymentText = `${account} ${financialAccount}`.replace(/\s+/g, "").toLowerCase();
  if (paymentText.includes("微信")) {
    return { ...entry, account: "微信支付", financialAccount: "" };
  }
  if (paymentText.includes("支付宝")) {
    return { ...entry, account: "支付宝", financialAccount: "" };
  }
  if (paymentText.includes("云闪付")) {
    return { ...entry, account: "云闪付", financialAccount: "" };
  }
  if (account === "京东支付") {
    const nextFinancialAccount = normalizeJdFinancialAccount(financialAccount);
    return nextFinancialAccount === financialAccount ? entry : { ...entry, financialAccount: nextFinancialAccount };
  }
  const nextFinancialAccount = normalizeJdFinancialAccount(financialAccount || account);
  return { ...entry, account: "京东支付", financialAccount: nextFinancialAccount };
}

function normalizeJdManualEntry(entry) {
  const sourceText = `${entry?.scope || ""} ${entry?.source || ""} ${entry?.merchant || ""}`;
  if (!sourceText.includes("京东")) return entry;
  return applyJdPaymentRule(entry);
}

function normalizeLatestImportedJdEntries(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry, index) => {
    if (index >= JD_LATEST_IMPORT_MIGRATION_COUNT || !String(entry?.merchant || "").includes("京东")) {
      return normalizeJdManualEntry(entry);
    }
    return applyJdPaymentRule({
      ...entry,
      scope: entry?.scope || "京东账单",
    });
  });
}

function normalizeLocalLedgerOverride(override) {
  return {
    type: String(override?.type || ""),
    merchant: String(override?.merchant || ""),
    account: String(override?.account || ""),
    financialAccount: String(override?.financialAccount || ""),
    category: String(override?.category || ""),
    subcategory: String(override?.subcategory || ""),
    transactionNo: String(override?.transactionNo || ""),
    note: String(override?.note || ""),
    dateTime: String(override?.dateTime || ""),
    amount: String(override?.amount || ""),
    deleted: Boolean(override?.deleted),
  };
}

function toLedgerDraft(row) {
  return {
    id: row.id,
    sourceId: row.sourceId || row.id,
    source: row.source,
    type: row.type,
    amount: Math.abs(Number(String(row.amount).replace(/[^\d.-]/g, ""))).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    merchant: row.merchant,
    account: row.account,
    financialAccount: row.financialAccount || "",
    category: row.category,
    subcategory: row.subcategory,
    categoryPath: row.subcategory ? `${row.category} / ${row.subcategory}` : row.category,
    transactionNo: row.transactionNo || "",
    note: row.note,
    datetime: toDatetimeLocalValue(row.dateTime),
    autoBookkeepingEnabled: Boolean(row.autoBookkeepingEnabled),
    autoBookkeepingCycle: row.autoBookkeepingCycle || "daily",
    autoBookkeepingTime: row.autoBookkeepingTime || "09:00",
  };
}

function createLedgerBatchDraft(type = "expense") {
  return {
    type,
    merchant: "",
    note: "",
    category: "",
    subcategory: "",
    categoryPath: "",
  };
}

function getNextRecurringStart(entry, fromDate = new Date()) {
  if (!entry?.datetime) return "";
  const cycle = entry.autoBookkeepingCycle || "daily";
  const [datePart, fallbackTime = "09:00"] = String(entry.datetime).split("T");
  let cursor = new Date(`${datePart}T${entry.autoBookkeepingTime || fallbackTime}:00`);
  if (Number.isNaN(cursor.getTime())) return "";

  const addMonths = (date, count) => {
    const next = new Date(date);
    next.setMonth(next.getMonth() + count);
    return next;
  };

  const advance = (date) => {
    if (cycle === "daily" || cycle === "workday") {
      date.setDate(date.getDate() + 1);
      return date;
    }
    if (cycle === "weekly") {
      date.setDate(date.getDate() + 7);
      return date;
    }
    if (cycle === "monthly") return addMonths(date, 1);
    if (cycle === "quarterly") return addMonths(date, 3);
    if (cycle === "halfYearly") return addMonths(date, 6);
    if (cycle === "yearly") return addMonths(date, 12);
    return null;
  };

  while (cursor <= fromDate || (cycle === "workday" && (cursor.getDay() === 0 || cursor.getDay() === 6))) {
    const nextCursor = advance(cursor);
    if (!nextCursor) return "";
    cursor = nextCursor;
  }

  return `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}T${String(
    cursor.getHours(),
  ).padStart(2, "0")}:${String(cursor.getMinutes()).padStart(2, "0")}`;
}

function flattenCategoryTargets(captureOptions) {
  if (!captureOptions?.categoriesByType) return [];
  const items = [];
  const seen = new Set();
  Object.entries(captureOptions.categoriesByType).forEach(([type, optionsByType]) => {
    const pushItem = (item) => {
      if (!item?.category) return;
      const key = `${type}|${item.path || item.category}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push({
        type,
        category: item.category,
        subcategory: item.subcategory || "",
        path: item.path || (item.subcategory ? `${item.category} / ${item.subcategory}` : item.category),
      });
    };
    (optionsByType?.recentCategoryOptions || []).forEach(pushItem);
    (optionsByType?.groupedCategoryOptions || []).forEach((group) => {
      (group.options || []).forEach(pushItem);
    });
  });
  return items;
}

function buildCategoryLedgerGroups(rows, detail) {
  if (!detail) return [];

  const groups = new Map();
  const categorySet = new Set(detail.categories || []);

  rows
    .filter((row) => row.type === detail.flow)
    .filter((row) => (detail.isOther ? categorySet.has(row.category || "") : (row.category || "") === detail.title))
    .sort((left, right) => String(right.dateTime).localeCompare(String(left.dateTime)))
    .forEach((row) => {
      const date = row.dateTime.slice(0, 10);
      const subcategory = row.subcategory?.trim() || "";
      const detailParts = row.merchant
        ? [row.merchant, row.account].filter(Boolean)
        : [row.note, row.account].filter(Boolean);
      const list = groups.get(date) || [];
      list.push({
        id: row.source === "manual" ? row.id : row.sourceId || buildLedgerEntryId(row),
        source: row.source || "ledger",
        icon: row.icon,
        tone: row.tone.trim().replace("tone-", "") || (row.type === "income" ? "income" : "fun"),
        title: subcategory || row.category,
        amount: row.amount,
        meta: [...new Set(detailParts)].join(" · ") || row.meta,
          time: row.dateTime.slice(11, 16),
          type: row.type,
          merchant: row.merchant || "",
          account: row.account || "",
          financialAccount: row.financialAccount || "",
          category: row.category || "",
        subcategory,
        note: row.note || "",
        dateTime: row.dateTime,
      });
      groups.set(date, list);
    });

  return [...groups.entries()].map(([date, groupedRows]) => ({
    date,
    rows: [...groupedRows].sort((left, right) => String(right.dateTime).localeCompare(String(left.dateTime))),
  }));
}

function mergeLedgerOverrides(data, overrides) {
  const monthLedger = {};

  Object.values(data.monthLedger)
    .flat()
    .forEach((row) => {
      const sourceId = buildLedgerEntryId(row);
      const override = overrides[sourceId];
      if (override?.deleted) {
        return;
      }
      const nextRow = override
        ? { ...row, ...override, sourceId, originalMerchant: row.merchant, originalNote: row.note }
        : { ...row, sourceId, originalMerchant: row.merchant, originalNote: row.note };
      const monthKey = nextRow.dateTime.slice(0, 7);
      if (!monthLedger[monthKey]) {
        monthLedger[monthKey] = [];
      }
      monthLedger[monthKey].push(nextRow);
    });

  return { ...data, monthLedger };
}

function mergeManualEntries(data, entries) {
  if (!entries.length) return data;

  const monthLedger = { ...data.monthLedger };

  const toLocalDateTimeString = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(
      date.getHours(),
    ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:00`;

  const addMonths = (date, count) => {
    const next = new Date(date);
    next.setMonth(next.getMonth() + count);
    return next;
  };

  const advanceRecurringCursor = (date, cycle) => {
    if (cycle === "daily" || cycle === "workday") {
      date.setDate(date.getDate() + 1);
      return date;
    }
    if (cycle === "weekly") {
      date.setDate(date.getDate() + 7);
      return date;
    }
    if (cycle === "monthly") return addMonths(date, 1);
    if (cycle === "quarterly") return addMonths(date, 3);
    if (cycle === "halfYearly") return addMonths(date, 6);
    if (cycle === "yearly") return addMonths(date, 12);
    return null;
  };

  const buildManualRow = (entry, overrides = {}) => ({
    id: overrides.id || entry.id,
    source: "manual",
    sourceId: overrides.sourceId || entry.id,
    type: entry.type,
    dateTime: overrides.dateTime || toDateTimeString(entry.datetime),
    category: entry.category,
    subcategory: entry.subcategory,
    account: entry.account,
    financialAccount: entry.financialAccount || "",
    transactionNo: entry.transactionNo || "",
    amount: toSignedAmountString(entry.amount, entry.type),
    merchant: entry.merchant,
    note: entry.note || "",
    icon: (entry.subcategory || entry.category || "记").slice(0, 1),
    tone: entry.type === "income" ? "tone-income" : "tone-fun",
    autoBookkeepingEnabled: Boolean(entry.autoBookkeepingEnabled),
    autoBookkeepingCycle: entry.autoBookkeepingCycle || "",
    autoBookkeepingTime: entry.autoBookkeepingTime || "",
  });

  const buildRecurringDates = (entry) => {
    if (!entry.autoBookkeepingEnabled || !entry.datetime) return [];
    const [datePart, fallbackTime = "09:00"] = String(entry.datetime).split("T");
    const base = new Date(`${datePart}T${entry.autoBookkeepingTime || fallbackTime}:00`);
    if (Number.isNaN(base.getTime())) return [];
    const cutoff = entry.autoBookkeepingUntil ? new Date(entry.autoBookkeepingUntil) : null;
    const horizon = cutoff && !Number.isNaN(cutoff.getTime()) && cutoff < new Date() ? cutoff : new Date();
    const cycle = entry.autoBookkeepingCycle || "daily";
    const includeBase = Boolean(entry.templateOnly);
    const dates = [];
    let cursor = new Date(base);
    while (cursor <= horizon) {
      if ((includeBase ? cursor >= base : cursor > base)) {
        if (cycle !== "workday" || (cursor.getDay() >= 1 && cursor.getDay() <= 5)) {
          dates.push(new Date(cursor));
        }
      }
      const nextCursor = advanceRecurringCursor(cursor, cycle);
      if (!nextCursor) {
        break;
      }
      cursor = nextCursor;
    }
    return dates;
  };

  entries.forEach((entry) => {
    if (!entry.templateOnly) {
      const row = buildManualRow(entry);
      const monthKey = row.dateTime.slice(0, 7);
      monthLedger[monthKey] = [row, ...(monthLedger[monthKey] || [])];
    }

    buildRecurringDates(entry).forEach((date, index) => {
      const dateTime = toLocalDateTimeString(date);
      const recurringMonthKey = dateTime.slice(0, 7);
      const recurringRow = buildManualRow(
        {
          ...entry,
          autoBookkeepingEnabled: false,
          autoBookkeepingCycle: "",
          autoBookkeepingTime: "",
        },
        {
          id: `${entry.id}__auto__${dateTime}`,
          sourceId: entry.id,
          dateTime,
        },
      );
      recurringRow.autoGeneratedFrom = entry.id;
      recurringRow.autoGeneratedIndex = index + 1;
      monthLedger[recurringMonthKey] = [recurringRow, ...(monthLedger[recurringMonthKey] || [])];
    });
  });

  const monthKeys = [...new Set([...data.monthKeys, ...Object.keys(monthLedger)])].sort((left, right) =>
    left.localeCompare(right),
  );

  return {
    ...data,
    monthLedger,
    monthKeys,
    latestMonth: monthKeys[monthKeys.length - 1] || data.latestMonth,
  };
}

function readIgnoredCorrectionKeys() {
  try {
    return JSON.parse(window.localStorage.getItem(ACCOUNTING_CORRECTION_IGNORE_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function readAcceptedCorrectionKeys() {
  try {
    return JSON.parse(window.localStorage.getItem(ACCOUNTING_CORRECTION_ACCEPT_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function readStoredScope() {
  try {
    return JSON.parse(window.localStorage.getItem(ACCOUNTING_SCOPE_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function readStoredRecentCategories() {
  try {
    return JSON.parse(window.localStorage.getItem(ACCOUNTING_RECENT_CATEGORY_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function mergeRecentCategoryOptions(captureOptions, recentCategories) {
  if (!captureOptions) return captureOptions;

  const categoriesByType = Object.fromEntries(
    Object.entries(captureOptions.categoriesByType || {}).map(([type, options]) => {
      const preferredPaths = recentCategories[type] || [];
      if (!preferredPaths.length) {
        return [type, options];
      }

      const optionMap = new Map();
      [...(options.recentCategoryOptions || []), ...((options.groupedCategoryOptions || []).flatMap((group) => group.options || []))].forEach(
        (item) => {
          if (!optionMap.has(item.path)) {
            optionMap.set(item.path, item);
          }
        },
      );

      return [
        type,
        {
          ...options,
          recentCategoryOptions: [
            ...preferredPaths.map((path) => optionMap.get(path)).filter(Boolean),
            ...(options.recentCategoryOptions || []).filter((item) => !preferredPaths.includes(item.path)),
          ].slice(0, 8),
        },
      ];
    }),
  );

  return { ...captureOptions, categoriesByType };
}

function readStoredCustomCategories() {
  try {
    return JSON.parse(window.localStorage.getItem(ACCOUNTING_CUSTOM_CATEGORY_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function mergeCustomCategoryOptions(captureOptions, customCategories) {
  if (!captureOptions) return captureOptions;

  const categoriesByType = Object.fromEntries(
    Object.entries(captureOptions.categoriesByType || {}).map(([type, options]) => {
      const additions = customCategories[type] || [];
      if (!additions.length) {
        return [type, options];
      }

      const recentCategoryOptions = [...(options.recentCategoryOptions || [])];
      const groupedCategoryOptions = [...(options.groupedCategoryOptions || [])].map((group) => ({
        ...group,
        options: [...(group.options || [])],
      }));

      additions.forEach((item) => {
        if (!recentCategoryOptions.some((option) => option.path === item.path)) {
          recentCategoryOptions.unshift(item);
        }

        const groupIndex = groupedCategoryOptions.findIndex((group) => group.group === item.category);
        if (groupIndex === -1) {
          groupedCategoryOptions.push({ group: item.category, options: [item] });
          return;
        }
        if (!groupedCategoryOptions[groupIndex].options.some((option) => option.path === item.path)) {
          groupedCategoryOptions[groupIndex].options.unshift(item);
        }
      });

      return [type, { ...options, recentCategoryOptions, groupedCategoryOptions }];
    }),
  );

  return { ...captureOptions, categoriesByType };
}

function hasHandledCorrection(keys, item) {
  const rowPrefix = `${item.rowKey}|`;
  const stableRowKey = [item.dateTime || "", item.amount || "", item.merchant || "", item.currentChoiceKey || ""].join("|");
  const stableSuggestionKey = [item.dateTime || "", item.amount || "", item.merchant || "", item.suggestedChoiceKey || ""].join("|");
  return (
    keys.includes(item.suggestionKey) ||
    keys.includes(item.rowKey) ||
    keys.includes(`${item.rowKey}|${item.currentChoiceKey}`) ||
    keys.includes(`${item.rowKey}|${item.suggestedChoiceKey}`) ||
    keys.includes(stableRowKey) ||
    keys.includes(stableSuggestionKey) ||
    keys.some((key) => key.startsWith(rowPrefix))
  );
}

function App() {
  const storedScope = typeof window === "undefined" ? {} : readStoredScope();
  const cachedSnapshot = readCachedJson(ACCOUNTING_SNAPSHOT_CACHE_STORAGE_KEY, null);
  const cachedManualEntries = normalizeLatestImportedJdEntries(
    readCachedJson(ACCOUNTING_MANUAL_ENTRIES_CACHE_STORAGE_KEY, []),
  );
  const cachedLedgerOverrides = readCachedJson(ACCOUNTING_LEDGER_OVERRIDES_CACHE_STORAGE_KEY, {});
  const [activeView, setActiveView] = useState("overview");
  const [theme, setTheme] = useState(() => readStoredTheme());
  const [syncProvider, setSyncProvider] = useState(() => readStoredSyncProvider());
  const [range, setRange] = useState(storedScope.range || "month");
  const [periodKey, setPeriodKey] = useState(storedScope.periodKey || cachedSnapshot?.latestMonth || "");
  const [trendRange, setTrendRange] = useState("month");
  const [categoryFlow, setCategoryFlow] = useState("expense");
  const [ledgerScopeMode, setLedgerScopeMode] = useState("month");
  const [isLedgerFilterOpen, setIsLedgerFilterOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState("全部");
  const [captureDraft, setCaptureDraft] = useState(null);
  const [activeLedgerEntry, setActiveLedgerEntry] = useState(null);
  const [isLedgerBatchEditMode, setIsLedgerBatchEditMode] = useState(false);
  const [selectedLedgerRowIds, setSelectedLedgerRowIds] = useState([]);
  const [activeLedgerBatchDraft, setActiveLedgerBatchDraft] = useState(null);
  const [activeCategoryDetail, setActiveCategoryDetail] = useState(null);
  const [isLedgerCategoryPickerOpen, setIsLedgerCategoryPickerOpen] = useState(false);
  const [isLedgerBatchCategoryPickerOpen, setIsLedgerBatchCategoryPickerOpen] = useState(false);
  const [ledgerOverrides, setLedgerOverrides] = useState(cachedLedgerOverrides);
  const [activePicker, setActivePicker] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [data, setData] = useState(cachedSnapshot);
  const [loadError, setLoadError] = useState("");
  const [manualEntries, setManualEntries] = useState(cachedManualEntries);
  const [meituanImportPreview, setMeituanImportPreview] = useState([]);
  const [meituanImportSummary, setMeituanImportSummary] = useState(null);
  const [meituanImportMessage, setMeituanImportMessage] = useState("");
  const [isMeituanImporting, setIsMeituanImporting] = useState(false);
  const [billImportSource, setBillImportSource] = useState("meituan");
  const meituanImportRequestRef = useRef(0);
  const [activeMeituanPreviewEntry, setActiveMeituanPreviewEntry] = useState(null);
  const [isMeituanPreviewCategoryPickerOpen, setIsMeituanPreviewCategoryPickerOpen] = useState(false);
  const [correctionSuggestions, setCorrectionSuggestions] = useState(null);
  const [isCorrectionPanelOpen, setIsCorrectionPanelOpen] = useState(false);
  const [shouldRefreshCorrections, setShouldRefreshCorrections] = useState(false);
  const [ignoredCorrectionKeys, setIgnoredCorrectionKeys] = useState(() =>
    typeof window === "undefined" ? [] : readIgnoredCorrectionKeys(),
  );
  const [acceptedCorrectionKeys, setAcceptedCorrectionKeys] = useState(() =>
    typeof window === "undefined" ? [] : readAcceptedCorrectionKeys(),
  );
  const [recentCategories, setRecentCategories] = useState(() =>
    typeof window === "undefined" ? {} : readStoredRecentCategories(),
  );
  const [customCategories, setCustomCategories] = useState(() =>
    typeof window === "undefined" ? {} : readStoredCustomCategories(),
  );
  const [backupStatusMessage, setBackupStatusMessage] = useState("");
  const [onedriveAccount, setOnedriveAccount] = useState(null);
  const [onedriveStatusMessage, setOnedriveStatusMessage] = useState("");
  const [isOnedriveBusy, setIsOnedriveBusy] = useState(false);
  const autoSyncTimeoutRef = useRef(null);
  const autoSyncFingerprintRef = useRef("");
  const isAutoSyncingRef = useRef(false);
  const isAutoPullingRef = useRef(false);
  const [overviewPullOffset, setOverviewPullOffset] = useState(0);
  const [isOverviewPulling, setIsOverviewPulling] = useState(false);
  const phoneShellRef = useRef(null);
  const overviewPullShellRef = useRef(null);
  const overviewPullStartRef = useRef(null);
  const overviewPullOffsetRef = useRef(0);
  const overviewRefreshPendingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    loadAccountingData()
      .then((loaded) => {
        if (!cancelled) {
          setData(loaded);
          setLoadError("");
          if (!storedScope.periodKey) {
            setPeriodKey(loaded.latestMonth);
          }
        }
      })
      .catch((error) => {
        if (!cancelled && !cachedSnapshot) {
          setLoadError(error instanceof Error ? error.message : "账本数据加载失败");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadAccountingLocalState({
      manualEntries: cachedManualEntries,
      ledgerOverrides: cachedLedgerOverrides,
    }).then((stored) => {
      if (!cancelled) {
        setManualEntries(normalizeLatestImportedJdEntries(stored.manualEntries || []));
        setLedgerOverrides(stored.ledgerOverrides || {});
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const refreshOnedriveAccount = () => {
      initializeOnedriveAuth()
        .then((account) => {
          if (!cancelled) {
            if (account) {
              setSyncProvider("onedrive");
            }
            setOnedriveAccount(
              account
                ? {
                    name: account.name || "",
                    username: account.username || "",
                  }
                : null,
            );
          }
        })
        .catch((error) => {
          if (!cancelled) {
            setOnedriveStatusMessage(error instanceof Error ? error.message : "OneDrive 初始化失败。");
          }
        });
    };

    refreshOnedriveAccount();

    const handlePageShow = () => {
      refreshOnedriveAccount();
    };

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  useEffect(() => {
    if (!periodKey) return;
    window.localStorage.setItem(
      ACCOUNTING_SCOPE_STORAGE_KEY,
      JSON.stringify({ range, periodKey }),
    );
  }, [range, periodKey]);

  useEffect(() => {
    window.localStorage.setItem(ACCOUNTING_THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem(ACCOUNTING_SYNC_PROVIDER_STORAGE_KEY, syncProvider);
  }, [syncProvider]);

  function buildSyncFingerprint(payload) {
    return JSON.stringify({
      manualEntries: payload.manualEntries,
      ledgerOverrides: payload.ledgerOverrides,
      recentCategories: payload.recentCategories,
      customCategories: payload.customCategories,
      ignoredCorrectionKeys: payload.ignoredCorrectionKeys,
      acceptedCorrectionKeys: payload.acceptedCorrectionKeys,
      theme: payload.theme,
      syncProvider: payload.syncProvider,
    });
  }

  useEffect(() => {
    if (syncProvider !== "onedrive" || !onedriveAccount) {
      autoSyncFingerprintRef.current = "";
      if (autoSyncTimeoutRef.current) {
        window.clearTimeout(autoSyncTimeoutRef.current);
        autoSyncTimeoutRef.current = null;
      }
      return;
    }

    const fingerprint = buildSyncFingerprint({
      manualEntries,
      ledgerOverrides,
      recentCategories,
      customCategories,
      ignoredCorrectionKeys,
      acceptedCorrectionKeys,
      theme,
      syncProvider,
    });

    if (!autoSyncFingerprintRef.current) {
      autoSyncFingerprintRef.current = fingerprint;
      return;
    }

    if (autoSyncFingerprintRef.current === fingerprint) {
      return;
    }

    autoSyncFingerprintRef.current = fingerprint;

    if (autoSyncTimeoutRef.current) {
      window.clearTimeout(autoSyncTimeoutRef.current);
    }

    autoSyncTimeoutRef.current = window.setTimeout(async () => {
      if (isAutoSyncingRef.current) {
        return;
      }
      isAutoSyncingRef.current = true;
      try {
        const payload = buildLocalBackupPayload();
        const syncedAt = await uploadBackupToOnedrive(payload);
        if (syncedAt) {
          writeStoredOnedriveExportAt(payload.exportedAt);
          setOnedriveStatusMessage(`已自动同步到 OneDrive：${formatOnedriveSyncTime(syncedAt)}`);
        }
      } catch (error) {
        setOnedriveStatusMessage(error instanceof Error ? error.message : "自动同步到 OneDrive 失败。");
      } finally {
        isAutoSyncingRef.current = false;
        autoSyncTimeoutRef.current = null;
      }
    }, 900);

    return () => {
      if (autoSyncTimeoutRef.current) {
        window.clearTimeout(autoSyncTimeoutRef.current);
        autoSyncTimeoutRef.current = null;
      }
    };
  }, [
    syncProvider,
    onedriveAccount,
    manualEntries,
    ledgerOverrides,
    recentCategories,
    customCategories,
    ignoredCorrectionKeys,
    acceptedCorrectionKeys,
    theme,
  ]);

  useEffect(() => {
    if (syncProvider !== "onedrive" || !onedriveAccount) {
      return;
    }

    pullLatestOnedriveBackup();

    const handleFocus = () => {
      pullLatestOnedriveBackup();
    };

    const handlePageShow = () => {
      pullLatestOnedriveBackup();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        pullLatestOnedriveBackup();
      }
    };

    const intervalId = window.setInterval(() => {
      pullLatestOnedriveBackup();
    }, 15000);

    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [syncProvider, onedriveAccount]);

  useEffect(() => {
    window.localStorage.setItem(
      ACCOUNTING_CORRECTION_IGNORE_STORAGE_KEY,
      JSON.stringify(ignoredCorrectionKeys.slice(-500)),
    );
  }, [ignoredCorrectionKeys]);

  useEffect(() => {
    window.localStorage.setItem(
      ACCOUNTING_CORRECTION_ACCEPT_STORAGE_KEY,
      JSON.stringify(acceptedCorrectionKeys.slice(-500)),
    );
  }, [acceptedCorrectionKeys]);

  useEffect(() => {
    window.localStorage.setItem(
      ACCOUNTING_RECENT_CATEGORY_STORAGE_KEY,
      JSON.stringify(recentCategories),
    );
  }, [recentCategories]);

  useEffect(() => {
    window.localStorage.setItem(
      ACCOUNTING_CUSTOM_CATEGORY_STORAGE_KEY,
      JSON.stringify(customCategories),
    );
  }, [customCategories]);

  useEffect(() => {
    if (!data) return;
    writeCachedJson(ACCOUNTING_SNAPSHOT_CACHE_STORAGE_KEY, data);
  }, [data]);

  useEffect(() => {
    writeCachedJson(ACCOUNTING_MANUAL_ENTRIES_CACHE_STORAGE_KEY, manualEntries);
    writeLocalManualEntries(manualEntries);
  }, [manualEntries]);

  useEffect(() => {
    writeCachedJson(ACCOUNTING_LEDGER_OVERRIDES_CACHE_STORAGE_KEY, ledgerOverrides);
    writeLocalLedgerOverrides(ledgerOverrides);
  }, [ledgerOverrides]);

  useEffect(() => {
    if (!data || !periodKey) return;

    const availablePeriods = buildAccountingSnapshot(
      data,
      range,
      range === "all" ? "all" : range === "year" ? data.latestMonth.slice(0, 4) : data.latestMonth,
      categoryFlow,
    ).periods;

    const isValid = availablePeriods.some((item) => item.key === periodKey);
    if (!isValid) {
      setPeriodKey(availablePeriods[0]?.key || "all");
    }
  }, [data, range, periodKey, categoryFlow]);

  const deferredView = useDeferredValue(activeView);
  const deferredPeriodKey = useDeferredValue(periodKey);
  const mergedData = data ? mergeManualEntries(mergeLedgerOverrides(data, ledgerOverrides), manualEntries) : null;
  const snapshot =
    mergedData && deferredPeriodKey
      ? buildAccountingSnapshot(mergedData, range, deferredPeriodKey, categoryFlow)
      : null;
  const trend = snapshot?.trendConfig?.[trendRange] || { labels: [], values: [], caption: "" };
  const trendPoints = formatTrendPoints(trend.values);
  const category = snapshot?.categoryConfig?.amount || {
    centerTop: "暂无数据",
    centerBottom: "0%",
    primary: { title: "暂无数据", meta: "0 笔 · 0", value: "0%", width: "100%", tags: ["暂无数据"] },
    legend: [],
    segments: [],
    caption: "",
  };
  const ledgerScopeSummary = summarizeLedgerRows(snapshot?.historyRows || []);
  const filterLedgerGroupsByType = (rows = []) =>
    buildLedgerGroups(rows)
      .map((group) => ({
        ...group,
        rows: group.rows.filter((row) => {
          if (activeFilter === "全部") return true;
          if (activeFilter === "收入") return row.type === "income";
          if (activeFilter === "支出") return row.type === "expense";
          return row.meta.includes(activeFilter) || row.title.includes(activeFilter);
        }),
      }))
      .filter((group) => group.rows.length > 0);
  const visibleLedgerGroups = filterLedgerGroupsByType(snapshot?.historyRows || []);
  const scopedLedgerGroups = filterLedgerGroupsByType(snapshot?.currentRows || []);
  const categoryDetailGroups = buildCategoryLedgerGroups(snapshot?.currentRows || [], activeCategoryDetail);
  const captureOptions = mergeRecentCategoryOptions(
    mergeCustomCategoryOptions(snapshot?.captureOptions, customCategories),
    recentCategories,
  );
  const captureTemplates = manualEntries
    .filter((entry) => entry?.autoBookkeepingEnabled && !entry?.autoBookkeepingUntil)
    .sort((left, right) =>
      String(right.savedAt || right.datetime || "").localeCompare(String(left.savedAt || left.datetime || "")),
    )
    .map((entry) => ({
      id: entry.id,
      type: entry.type || "expense",
      amount: entry.amount || "",
      merchant: entry.merchant || "",
      account: entry.account || "",
      financialAccount: entry.financialAccount || "",
      category: entry.category || "",
      subcategory: entry.subcategory || "",
      categoryPath: entry.subcategory ? `${entry.category} / ${entry.subcategory}` : entry.category || "",
      note: entry.note || "",
      autoBookkeepingCycle: entry.autoBookkeepingCycle || "daily",
      autoBookkeepingTime: entry.autoBookkeepingTime || "09:00",
    }));
  const visibleLedgerRows = visibleLedgerGroups.flatMap((group) => group.rows || []);
  const selectedLedgerRows = visibleLedgerRows.filter((row) => selectedLedgerRowIds.includes(row.id));
  const backupSummary = {
    manualEntryCount: manualEntries.length,
    ledgerOverrideCount: Object.keys(ledgerOverrides || {}).length,
  };

  const resetOverviewPull = () => {
    overviewPullStartRef.current = null;
    overviewPullOffsetRef.current = 0;
    setIsOverviewPulling(false);
    setOverviewPullOffset(0);
    if (overviewPullShellRef.current) {
      overviewPullShellRef.current.style.transform = "translate3d(0, 0, 0)";
    }
  };

  const beginOverviewPull = (clientY) => {
    const phoneShell = phoneShellRef.current;
    if (deferredView !== "overview" || !phoneShell || phoneShell.scrollTop > 0) {
      return;
    }
    overviewPullStartRef.current = clientY;
    setIsOverviewPulling(true);
  };

  const moveOverviewPull = (clientY) => {
    if (overviewPullStartRef.current == null) {
      return 0;
    }
    const delta = clientY - overviewPullStartRef.current;
    if (delta <= 0) {
      overviewPullOffsetRef.current = 0;
      if (overviewPullShellRef.current) {
        overviewPullShellRef.current.style.transform = "translate3d(0, 0, 0)";
      }
      return 0;
    }
    const nextOffset = Math.min(78, delta * 0.38);
    overviewPullOffsetRef.current = nextOffset;
    if (overviewPullShellRef.current) {
      overviewPullShellRef.current.style.transform = `translate3d(0, ${nextOffset}px, 0)`;
    }
    return nextOffset;
  };

  const endOverviewPull = () => {
    if (overviewPullStartRef.current == null) {
      return;
    }
    const shouldRefresh = overviewPullOffsetRef.current >= 54 && !overviewRefreshPendingRef.current;
    resetOverviewPull();
    if (shouldRefresh) {
      overviewRefreshPendingRef.current = true;
      window.setTimeout(() => {
        window.location.reload();
      }, 120);
    }
  };

  useEffect(() => {
    if (!snapshot?.captureOptions?.draft) return;
    setCaptureDraft(snapshot.captureOptions.draft);
    setActiveLedgerEntry(null);
    setIsLedgerBatchEditMode(false);
    setSelectedLedgerRowIds([]);
    setActiveLedgerBatchDraft(null);
    setActiveCategoryDetail(null);
    setIsLedgerCategoryPickerOpen(false);
    setIsLedgerBatchCategoryPickerOpen(false);
    setActivePicker("");
        setSaveMessage("");
        setCorrectionSuggestions(null);
    setIsCorrectionPanelOpen(false);
    setShouldRefreshCorrections(false);
  }, [snapshot?.periodLabel]);

  useEffect(() => {
    setIsLedgerBatchEditMode(false);
    setSelectedLedgerRowIds([]);
    setActiveLedgerBatchDraft(null);
    setIsLedgerBatchCategoryPickerOpen(false);
  }, [activeFilter]);

  useEffect(() => {
    if (!isLedgerBatchEditMode) return;
    setSelectedLedgerRowIds((current) => {
      const next = current.filter((id) => visibleLedgerRows.some((row) => row.id === id));
      if (!next.length && current.length) {
        setActiveLedgerBatchDraft(null);
        setIsLedgerBatchCategoryPickerOpen(false);
        setSaveMessage("");
      }
      return next;
    });
  }, [isLedgerBatchEditMode, visibleLedgerRows]);

  useEffect(() => {
    if (!shouldRefreshCorrections || activeLedgerEntry || !snapshot) return;
    setCorrectionSuggestions(
      buildLedgerCorrectionSuggestions(snapshot.currentRows || [], snapshot.historyRows || []).filter(
        (item) =>
          !hasHandledCorrectionWithLegacy(ignoredCorrectionKeys, item) &&
          !hasHandledCorrectionWithLegacy(acceptedCorrectionKeys, item) &&
          !acceptedCorrectionKeys.includes(`${item.rowKey}|${item.currentChoiceKey}`),
      ),
    );
    setIsCorrectionPanelOpen(true);
    setShouldRefreshCorrections(false);
  }, [shouldRefreshCorrections, activeLedgerEntry, snapshot, ignoredCorrectionKeys, acceptedCorrectionKeys]);

  async function updateManualEntry(entryId, entry) {
    const nextEntry = normalizeLocalManualEntry(entry, entryId);
    let didUpdate = false;
    const nextItems = manualEntries.map((item) => {
      if (item.id !== entryId) return item;
      didUpdate = true;
      return nextEntry;
    });
    setManualEntries(didUpdate ? nextItems : [nextEntry, ...manualEntries]);
    return true;
  }

  function buildLocalBackupPayload() {
    return {
      version: ACCOUNTING_LOCAL_BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      manualEntries,
      ledgerOverrides,
      recentCategories,
      customCategories,
      ignoredCorrectionKeys,
      acceptedCorrectionKeys,
      theme,
      syncProvider,
    };
  }

  async function pullLatestOnedriveBackup() {
    if (
      syncProvider !== "onedrive" ||
      !onedriveAccount ||
      isAutoPullingRef.current ||
      isAutoSyncingRef.current ||
      autoSyncTimeoutRef.current
    ) {
      return;
    }
    isAutoPullingRef.current = true;
    try {
      const payload = await downloadBackupFromOnedrive();
      if (!payload?.exportedAt) {
        return;
      }
      const lastKnownExportAt = readStoredOnedriveExportAt();
      if (lastKnownExportAt && payload.exportedAt <= lastKnownExportAt) {
        return;
      }
      const restored = applyLocalBackupPayload(payload);
      writeStoredOnedriveExportAt(payload.exportedAt);
      setOnedriveStatusMessage(
        `已自动拉取 OneDrive：${restored.manualEntries.length} 笔流水，${Object.keys(restored.ledgerOverrides).length} 条修正。`,
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes("还没有账本同步文件")) {
        return;
      }
      setOnedriveStatusMessage(error instanceof Error ? error.message : "自动从 OneDrive 拉取失败。");
    } finally {
      isAutoPullingRef.current = false;
    }
  }

  function applyLocalBackupPayload(payload) {
    const overrideEntries =
      payload?.ledgerOverrides && typeof payload.ledgerOverrides === "object" && !Array.isArray(payload.ledgerOverrides)
        ? Object.entries(payload.ledgerOverrides)
        : null;
    if (!Array.isArray(payload?.manualEntries) || !overrideEntries) {
      throw new Error("备份文件格式不正确。");
    }
    const nextManualEntries = normalizeLatestImportedJdEntries(
      payload.manualEntries.map((entry) => normalizeLocalManualEntry(entry, entry?.id || createLocalEntryId())),
    );
    const nextLedgerOverrides = Object.fromEntries(
      overrideEntries.map(([key, value]) => [key, normalizeLocalLedgerOverride(value)]),
    );
    const nextRecentCategories =
      payload?.recentCategories && typeof payload.recentCategories === "object" && !Array.isArray(payload.recentCategories)
        ? payload.recentCategories
        : {};
    const nextCustomCategories =
      payload?.customCategories && typeof payload.customCategories === "object" && !Array.isArray(payload.customCategories)
        ? payload.customCategories
        : {};
    const nextIgnoredCorrectionKeys = Array.isArray(payload?.ignoredCorrectionKeys) ? payload.ignoredCorrectionKeys : [];
    const nextAcceptedCorrectionKeys = Array.isArray(payload?.acceptedCorrectionKeys) ? payload.acceptedCorrectionKeys : [];
    const nextTheme = themeOptions.some((option) => option.key === payload?.theme) ? payload.theme : theme;
    const nextSyncProvider = payload?.syncProvider === "onedrive" ? "onedrive" : "local";
    autoSyncFingerprintRef.current = buildSyncFingerprint({
      manualEntries: nextManualEntries,
      ledgerOverrides: nextLedgerOverrides,
      recentCategories: nextRecentCategories,
      customCategories: nextCustomCategories,
      ignoredCorrectionKeys: nextIgnoredCorrectionKeys,
      acceptedCorrectionKeys: nextAcceptedCorrectionKeys,
      theme: nextTheme,
      syncProvider: nextSyncProvider,
    });
    startTransition(() => {
      setManualEntries(nextManualEntries);
      setLedgerOverrides(nextLedgerOverrides);
      setRecentCategories(nextRecentCategories);
      setCustomCategories(nextCustomCategories);
      setIgnoredCorrectionKeys(nextIgnoredCorrectionKeys);
      setAcceptedCorrectionKeys(nextAcceptedCorrectionKeys);
      setTheme(nextTheme);
      setSyncProvider(nextSyncProvider);
    });
    if (payload?.exportedAt) {
      writeStoredOnedriveExportAt(payload.exportedAt);
    }
    return {
      manualEntries: nextManualEntries,
      ledgerOverrides: nextLedgerOverrides,
    };
  }

  function handleExportLocalBackup() {
    if (typeof window === "undefined") return;
    const payload = buildLocalBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `accounting-local-backup-${payload.exportedAt.slice(0, 10)}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
    setBackupStatusMessage(
      `已导出本地备份：${manualEntries.length} 笔流水，${Object.keys(ledgerOverrides || {}).length} 条修正。`,
    );
  }

  async function handleImportLocalBackup(file) {
    if (!file) return;
    if (typeof window !== "undefined" && !window.confirm("导入会覆盖当前设备上的本地账本数据，继续吗？")) {
      return;
    }
    try {
      const payload = JSON.parse(await file.text());
      const restored = applyLocalBackupPayload(payload);
      setBackupStatusMessage(
        `已恢复本地备份：${restored.manualEntries.length} 笔流水，${Object.keys(restored.ledgerOverrides).length} 条修正。`,
      );
    } catch (error) {
      setBackupStatusMessage(error instanceof Error ? error.message : "备份恢复失败。");
    }
  }

  async function handleOnedriveLogin() {
    setIsOnedriveBusy(true);
    setSyncProvider("onedrive");
    setOnedriveStatusMessage("正在跳转到 OneDrive 登录...");
    try {
      const account = await loginToOnedrive();
      if (account) {
        setOnedriveAccount({
          name: account.name || "",
          username: account.username || "",
        });
        setOnedriveStatusMessage(`已连接 ${account.name || account.username || "OneDrive"}。`);
      }
      setIsOnedriveBusy(false);
    } catch (error) {
      setOnedriveStatusMessage(error instanceof Error ? error.message : "OneDrive 登录失败。");
      setIsOnedriveBusy(false);
    }
  }

  async function handleOnedriveLogout() {
    setIsOnedriveBusy(true);
    setOnedriveStatusMessage("正在退出 OneDrive...");
    setOnedriveAccount(null);
    setIsOnedriveBusy(false);
    try {
      await logoutFromOnedrive();
    } catch (error) {
      setOnedriveStatusMessage(error instanceof Error ? error.message : "OneDrive 退出失败。");
      setIsOnedriveBusy(false);
    }
  }

  async function handleUploadToOnedrive() {
    setIsOnedriveBusy(true);
    setOnedriveStatusMessage("正在把本地账本同步到 OneDrive...");
    try {
      const payload = buildLocalBackupPayload();
      const syncedAt = await uploadBackupToOnedrive(payload);
      if (syncedAt) {
        writeStoredOnedriveExportAt(payload.exportedAt);
        setOnedriveStatusMessage(`已同步到 OneDrive：${formatOnedriveSyncTime(syncedAt)}`);
      }
    } catch (error) {
      setOnedriveStatusMessage(error instanceof Error ? error.message : "同步到 OneDrive 失败。");
    } finally {
      setIsOnedriveBusy(false);
    }
  }

  async function handleDownloadFromOnedrive() {
    if (typeof window !== "undefined" && !window.confirm("从 OneDrive 拉取会覆盖当前设备上的本地账本数据，继续吗？")) {
      return;
    }
    setIsOnedriveBusy(true);
    setOnedriveStatusMessage("正在从 OneDrive 拉取账本...");
    try {
      const payload = await downloadBackupFromOnedrive();
      if (!payload) return;
      const restored = applyLocalBackupPayload(payload);
      setOnedriveStatusMessage(
        `已从 OneDrive 拉取：${restored.manualEntries.length} 笔流水，${Object.keys(restored.ledgerOverrides).length} 条修正。`,
      );
    } catch (error) {
      setOnedriveStatusMessage(error instanceof Error ? error.message : "从 OneDrive 拉取失败。");
    } finally {
      setIsOnedriveBusy(false);
    }
  }

  async function saveLedgerOverride(entryId, override) {
    const next = {
      ...ledgerOverrides,
      [entryId]: normalizeLocalLedgerOverride(override),
    };
    setLedgerOverrides(next);
    return true;
  }

  async function applyLedgerBatchEdit() {
    if (!selectedLedgerRows.length || !activeLedgerBatchDraft) return false;
    const merchantValue = activeLedgerBatchDraft.merchant.trim();
    const noteValue = activeLedgerBatchDraft.note.trim();
    const shouldUpdateMerchant = merchantValue.length > 0;
    const shouldUpdateNote = noteValue.length > 0;
    const shouldUpdateCategory = Boolean(activeLedgerBatchDraft.category);
    if (!shouldUpdateMerchant && !shouldUpdateNote && !shouldUpdateCategory) {
      setSaveMessage("请至少填写商家、备注或选择分类。");
      return false;
    }

    const nextOverrides = { ...ledgerOverrides };
    let latestManualItems = manualEntries;

    for (const row of selectedLedgerRows) {
      const nextMerchant = shouldUpdateMerchant ? merchantValue : row.merchant || "";
      const nextNote = shouldUpdateNote ? noteValue : row.note || "";
      const nextCategory = shouldUpdateCategory ? activeLedgerBatchDraft.category : row.category;
      const nextSubcategory = shouldUpdateCategory ? activeLedgerBatchDraft.subcategory || "" : row.subcategory || "";

      if (row.source === "manual") {
        latestManualItems = latestManualItems.map((item) =>
          item.id === row.id
            ? normalizeLocalManualEntry({
                ...item,
                type: row.type,
                datetime: toDatetimeLocalValue(row.dateTime),
                merchant: nextMerchant,
                account: row.account || "",
                financialAccount: row.financialAccount || "",
                category: nextCategory,
                subcategory: nextSubcategory,
                transactionNo: row.transactionNo || "",
                note: nextNote,
                amount: toUnsignedAmountString(row.amount),
              }, row.id)
            : item,
        );
        continue;
      }

      nextOverrides[row.sourceId || row.id] = normalizeLocalLedgerOverride({
        type: row.type,
        dateTime: row.dateTime,
        merchant: nextMerchant,
        account: row.account || "",
        financialAccount: row.financialAccount || "",
        category: nextCategory,
        subcategory: nextSubcategory,
        transactionNo: row.transactionNo || "",
        note: nextNote,
        amount: row.amount,
      });
    }

    if (latestManualItems !== manualEntries) {
      setManualEntries(latestManualItems);
    }
    if (selectedLedgerRows.some((row) => row.source !== "manual")) {
      setLedgerOverrides(nextOverrides);
    }

    setSaveMessage(`已批量修改 ${selectedLedgerRows.length} 笔流水。`);
    setActiveLedgerBatchDraft(null);
    setSelectedLedgerRowIds([]);
    setIsLedgerBatchEditMode(false);
    setIsLedgerBatchCategoryPickerOpen(false);
    return true;
  }

  async function deleteLedgerRow(row) {
    if (!row) return;
    if (row.source === "manual") {
      setManualEntries(manualEntries.filter((item) => item.id !== row.id));
      return true;
    }

    const next = {
      ...ledgerOverrides,
      [row.id]: normalizeLocalLedgerOverride({
        ...(ledgerOverrides[row.id] || {
          type: row.type,
          merchant: row.merchant,
          account: row.account,
          financialAccount: row.financialAccount || "",
          category: row.category,
          subcategory: row.subcategory,
          transactionNo: row.transactionNo || "",
          note: row.note,
          dateTime: row.dateTime,
          amount: row.amount,
        }),
        deleted: true,
      }),
    };
    setLedgerOverrides(next);
    return true;
  }

  async function deleteSelectedLedgerRows() {
    if (!selectedLedgerRows.length) return false;

    const manualIds = new Set(
      selectedLedgerRows.filter((row) => row.source === "manual").map((row) => row.id),
    );

    if (manualIds.size) {
      setManualEntries((current) => current.filter((item) => !manualIds.has(item.id)));
    }

    if (selectedLedgerRows.some((row) => row.source !== "manual")) {
      setLedgerOverrides((current) => {
        const next = { ...current };
        for (const row of selectedLedgerRows) {
          if (row.source === "manual") {
            continue;
          }
          const key = row.sourceId || row.id;
          next[key] = normalizeLocalLedgerOverride({
            ...(current[key] || {
              type: row.type,
              merchant: row.merchant,
              account: row.account,
              financialAccount: row.financialAccount || "",
              category: row.category,
              subcategory: row.subcategory,
              transactionNo: row.transactionNo || "",
              note: row.note,
              dateTime: row.dateTime,
              amount: row.amount,
            }),
            deleted: true,
          });
        }
        return next;
      });
    }

    setSaveMessage(`已批量删除 ${selectedLedgerRows.length} 笔流水。`);
    setSelectedLedgerRowIds([]);
    setActiveLedgerBatchDraft(null);
    setIsLedgerBatchEditMode(false);
    setIsLedgerBatchCategoryPickerOpen(false);
    return true;
  }

  async function handleCaptureSubmit() {
      const entry = {
        type: captureDraft.type,
        amount: String(captureDraft.amount || "").replace(/,/g, ""),
        merchant: captureDraft.merchant,
        account: captureDraft.account,
        financialAccount: captureDraft.financialAccount || "",
        category: captureDraft.category,
        subcategory: captureDraft.subcategory,
        transactionNo: captureDraft.transactionNo || "",
        note: captureDraft.note || "",
        datetime: captureDraft.datetime,
        savedAt: new Date().toISOString(),
        scope: snapshot.periodLabel,
        autoBookkeepingEnabled: Boolean(captureDraft.autoBookkeepingEnabled),
        autoBookkeepingCycle: captureDraft.autoBookkeepingCycle || "",
        autoBookkeepingTime: captureDraft.autoBookkeepingTime || "",
      };

    try {
      setManualEntries((current) => [normalizeLocalManualEntry(entry), ...current]);
      setSaveMessage(`已保存到本地账本，最近一笔时间：${captureDraft.datetime.replace("T", " ")}`);
    } catch {
      setSaveMessage("确认入账失败，请稍后重试。");
    }
  }

  async function handleMeituanImportFile(file) {
    if (!file) return;
    const requestId = meituanImportRequestRef.current + 1;
    meituanImportRequestRef.current = requestId;
    setIsMeituanImporting(true);
    setMeituanImportPreview([]);
    setMeituanImportSummary(null);
    setMeituanImportMessage("");
    try {
      const payload = await buildLocalImportPreview(file, billImportSource, snapshot?.historyRows || []);
      if (meituanImportRequestRef.current !== requestId) return;
      const previewItems = payload.items || [];
      const totalCount = payload.total_count || 0;
      const newCount = payload.new_count || 0;
      const duplicateCount = payload.duplicate_count || 0;
      setMeituanImportPreview(previewItems);
      setMeituanImportSummary({
        total: totalCount,
        newCount,
        duplicateCount,
      });
      if (!newCount && duplicateCount) {
        setMeituanImportMessage(
          `已识别 ${totalCount} 笔，当前全部与历史流水重复，无需重复导入。下方保留重复项供核对。`,
        );
      } else {
        setMeituanImportMessage(`已识别 ${totalCount} 笔，其中 ${newCount} 笔可直接导入。`);
      }
    } catch (error) {
      if (meituanImportRequestRef.current !== requestId) return;
      setMeituanImportMessage(
        error instanceof Error && error.message
          ? error.message
          : "账单解析失败，请确认文件为对应账单明细。",
      );
      setMeituanImportPreview([]);
      setMeituanImportSummary(null);
    } finally {
      if (meituanImportRequestRef.current === requestId) {
        setIsMeituanImporting(false);
      }
    }
  }

  async function handleMeituanImportCommit(items = meituanImportPreview) {
    const importableItems = items.filter((item) => item.duplicate_status === "new");
    if (!importableItems.length) {
      setMeituanImportMessage("当前没有可导入的新流水。");
      return;
    }
    setIsMeituanImporting(true);
    setMeituanImportMessage(`正在导入 ${importableItems.length} 笔新流水...`);
    try {
      const importedItems = [...importableItems]
        .reverse()
        .map((item) =>
          normalizeLocalManualEntry({
            id: item.import_id || createLocalEntryId(),
            type: item.type || "expense",
            amount: String(item.amount || "").replace(/^[+-]/, ""),
            merchant: item.merchant || "",
            account: item.account || "",
            financialAccount: item.financialAccount || "",
            category: item.category || "",
            subcategory: item.subcategory || "",
            transactionNo: item.transactionNo || "",
            note: item.note || "",
            datetime: toDatetimeLocalValue(item.datetime || ""),
            savedAt: new Date().toISOString(),
            scope: BILL_IMPORT_SOURCE_META[billImportSource]?.title.replace("导入", "") || "账单",
          }, item.import_id || createLocalEntryId()),
        );
      const existingIds = new Set(manualEntries.map((item) => item.id));
      const dedupedImportedItems = importedItems.filter((item) => !existingIds.has(item.id));
      setManualEntries((current) => [...dedupedImportedItems, ...current]);
      const importedCount = dedupedImportedItems.length;
      const skippedCount = importableItems.length - importedCount;
      const importedIds = new Set(importableItems.map((item) => item.import_id));
      const nextPreview = meituanImportPreview.filter((item) => !importedIds.has(item.import_id));
      const nextNewCount = nextPreview.filter((item) => item.duplicate_status === "new").length;
      const nextDuplicateCount = nextPreview.filter((item) => item.duplicate_status !== "new").length;
      if (importedCount && skippedCount) {
        setMeituanImportMessage(
          `已导入 ${importedCount} 笔${BILL_IMPORT_SOURCE_META[billImportSource]?.successLabel || "流水"}，跳过 ${skippedCount} 笔重复记录。`,
        );
      } else if (importedCount) {
        setMeituanImportMessage(
          nextDuplicateCount && !nextNewCount
            ? `已导入 ${importedCount} 笔${BILL_IMPORT_SOURCE_META[billImportSource]?.successLabel || "流水"}。剩余 ${nextDuplicateCount} 笔与历史重复，保留供核对。`
            : `已导入 ${importedCount} 笔${BILL_IMPORT_SOURCE_META[billImportSource]?.successLabel || "流水"}。`,
        );
      } else if (skippedCount) {
        setMeituanImportMessage(`没有新增流水，已跳过 ${skippedCount} 笔重复记录。`);
      } else {
        setMeituanImportMessage("当前没有新增流水。");
      }
      setMeituanImportPreview(nextPreview);
      setMeituanImportSummary(
        nextPreview.length
          ? {
              total: nextPreview.length,
              newCount: nextPreview.filter((item) => item.duplicate_status === "new").length,
              duplicateCount: nextPreview.filter((item) => item.duplicate_status !== "new").length,
            }
          : null,
      );
    } catch {
      setMeituanImportMessage("导入失败，请稍后重试。");
    } finally {
      setIsMeituanImporting(false);
    }
  }

  function handleMeituanImportCurrentPageCommit() {
    handleMeituanImportCommit(meituanImportPreview.slice(0, MEITUAN_IMPORT_PREVIEW_PAGE_SIZE));
  }

  function handleMeituanPreviewPick(item) {
      setActiveMeituanPreviewEntry({
        import_id: item.import_id,
      duplicate_status: item.duplicate_status,
      duplicate_reason: item.duplicate_reason || "",
      matched_row: item.matched_row || "",
      order_title: item.order_title || "",
      type: item.type || captureDraft?.type || "expense",
      amount: String(item.amount || "").replace(/^[+-]/, ""),
      merchant: item.merchant || "",
        account: item.account || "",
        financialAccount: item.financialAccount || "",
        category: item.category || "",
        subcategory: item.subcategory || "",
        categoryPath: item.category && item.subcategory ? `${item.category} / ${item.subcategory}` : "",
        datetime: toDatetimeLocalValue(item.datetime || item.dateTime || captureDraft?.datetime || ""),
        transactionNo: item.transactionNo || "",
        note: item.note || item.order_title || "",
      });
    setIsMeituanPreviewCategoryPickerOpen(false);
  }

  function handleMeituanPreviewDraftChange(field, value) {
    setActiveMeituanPreviewEntry((current) => {
      if (!current) return current;
      if (field === "type") {
        const nextOptions = captureOptions.categoriesByType[value] || {
          recentCategoryOptions: [],
          groupedCategoryOptions: [],
        };
        const fallback = nextOptions.recentCategoryOptions[0] || nextOptions.groupedCategoryOptions[0]?.options[0] || null;
        return {
          ...current,
          type: value,
          category: fallback?.category || "",
          subcategory: fallback?.subcategory || "",
          categoryPath: fallback?.path || "",
        };
      }
      return { ...current, [field]: value };
    });
  }

  function handleMeituanPreviewSave() {
    if (!activeMeituanPreviewEntry) return;
    setMeituanImportPreview((current) =>
      current.map((item) =>
        item.import_id === activeMeituanPreviewEntry.import_id
          ? {
              ...item,
              type: activeMeituanPreviewEntry.type,
              amount: activeMeituanPreviewEntry.amount,
              merchant: activeMeituanPreviewEntry.merchant,
                account: activeMeituanPreviewEntry.account,
                financialAccount: activeMeituanPreviewEntry.financialAccount || "",
                category: activeMeituanPreviewEntry.category,
                subcategory: activeMeituanPreviewEntry.subcategory,
                datetime: activeMeituanPreviewEntry.datetime,
                transactionNo: activeMeituanPreviewEntry.transactionNo || "",
                note: activeMeituanPreviewEntry.note || "",
              }
            : item,
        ),
      );
    setMeituanImportMessage("已更新待导入流水，点击批量按钮后才会真正入账。");
    setActiveMeituanPreviewEntry(null);
    setIsMeituanPreviewCategoryPickerOpen(false);
  }

  useEffect(() => {
    if (deferredView !== "overview") {
      resetOverviewPull();
    }
  }, [deferredView]);

  if (loadError) {
    return (
      <main className="ui-stage" data-theme={theme}>
          <section className="phone-frame">
            <div className="phone-shell" data-theme={theme}>
            <article className="mobile-card">
              <div className="section-head">
                <div>
                  <p className="eyebrow">记账数据</p>
                  <h2>加载失败</h2>
                </div>
              </div>
              <div className="page-note" data-tone="error">
                {loadError}
              </div>
            </article>
          </div>
        </section>
      </main>
    );
  }

  if (!snapshot || !captureDraft) {
    return (
      <main className="ui-stage" data-theme={theme}>
          <section className="phone-frame">
            <div className="phone-shell" data-theme={theme}>
            <article className="mobile-card">
              <div className="section-head">
                <div>
                  <p className="eyebrow">记账数据</p>
                  <h2>正在读取真实账本</h2>
                </div>
              </div>
              <div className="trend-caption">正在加载最新月份的流水、分类和收入汇总。</div>
            </article>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="ui-stage" data-theme={theme}>
        <section className="phone-frame">
          <div ref={phoneShellRef} className="phone-shell" data-theme={theme}>
          {deferredView === "overview" ? (
            <div
              ref={overviewPullShellRef}
              className={`overview-pull-shell${isOverviewPulling ? " is-pulling" : ""}`}
              style={{ transform: `translate3d(0, ${overviewPullOffset}px, 0)` }}
              onTouchStart={(event) => {
                if (event.touches.length === 1) {
                  beginOverviewPull(event.touches[0].clientY);
                }
              }}
              onTouchMove={(event) => {
                if (event.touches.length !== 1) {
                  return;
                }
                const nextOffset = moveOverviewPull(event.touches[0].clientY);
                if (nextOffset > 0) {
                  event.preventDefault();
                }
              }}
              onTouchEnd={endOverviewPull}
              onTouchCancel={endOverviewPull}
            >
              <header className="app-topbar">
                <div>
                  <p className="eyebrow">家庭账本</p>
                  <h1>{snapshot.title}</h1>
                </div>
                  <button className="topbar-avatar" type="button" onClick={() => setTabState(setActiveView, "my")}>
                    林
                  </button>
              </header>

              <section className="balance-card">
                <ScopeControls
                  range={range}
                  onRangeChange={(nextRange) => {
                    const periods = data ? buildAccountingSnapshot(data, nextRange, nextRange === "all" ? "all" : nextRange === "year" ? data.latestMonth.slice(0, 4) : data.latestMonth, categoryFlow).periods : [];
                    setTabState(setRange, nextRange);
                    setTabState(setPeriodKey, periods[0]?.key || "all");
                  }}
                  periodKey={periodKey}
                  onPeriodChange={(value) => setTabState(setPeriodKey, value)}
                  periods={snapshot.periods}
                  periodLabel={snapshot.periodLabel}
                />
                <div className="balance-head">
                  <div>
                    <span className="stat-label">{snapshot.summaryLabel}</span>
                    <strong>{snapshot.summary.balance}</strong>
                  </div>
                </div>
                <div className="balance-metrics">
                  <article>
                    <span>收入</span>
                    <strong>{snapshot.summary.income}</strong>
                  </article>
                  <article>
                    <span>支出</span>
                    <strong>{snapshot.summary.expense}</strong>
                  </article>
                </div>
              </section>
              <OverviewView
                isActive
                fixedBills={snapshot.fixedBills}
                dailySpend={snapshot.dailySpend}
                summary={snapshot.summary}
                scopeLabel={range === "month" ? "本月" : range === "year" ? "本年" : "本期"}
              />
            </div>
          ) : null}

          {deferredView === "ledger" ? (
            <section className="scope-summary-card ledger-scope-card">
              <section className="global-filter-card">
                <div className="global-filter-inline ledger-scope-bar">
                  <div className="ledger-scope-controls">
                    <div className="inline-range-switch">
                      {(isLedgerFilterOpen
                        ? [
                            { key: "month", label: "月" },
                            { key: "year", label: "年" },
                            { key: "all", label: "全部" },
                          ]
                        : [
                            { key: "month", label: "月" },
                            { key: "year", label: "年" },
                          ]).map((item) => (
                        <button
                          key={item.key}
                          className={`switch-chip${
                            (isLedgerFilterOpen ? range : ledgerScopeMode) === item.key ? " is-active" : ""
                          }`}
                          type="button"
                          onClick={() => {
                            if (!isLedgerFilterOpen) {
                              setTabState(setLedgerScopeMode, item.key);
                              return;
                            }
                            const periods = data
                              ? buildAccountingSnapshot(
                                  data,
                                  item.key,
                                  item.key === "all"
                                    ? "all"
                                    : item.key === "year"
                                      ? data.latestMonth.slice(0, 4)
                                      : data.latestMonth,
                                  categoryFlow,
                                ).periods
                              : [];
                            setTabState(setRange, item.key);
                            setTabState(setPeriodKey, periods[0]?.key || "all");
                          }}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                    {isLedgerFilterOpen ? (
                      <select
                        className="period-select ledger-scope-select"
                        value={periodKey}
                        disabled={range === "all"}
                        onChange={(event) => setTabState(setPeriodKey, event.target.value)}
                      >
                        {snapshot.periods.map((item) => (
                          <option key={item.key} value={item.key}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                  <button
                    className={`tag button-tag ledger-filter correction-filter ledger-scope-filter${isLedgerFilterOpen ? " is-active" : ""}`}
                    type="button"
                    onClick={() => setTabState(setIsLedgerFilterOpen, !isLedgerFilterOpen)}
                  >
                    筛选
                  </button>
                </div>
              </section>
              <div className="scope-summary-strip">
                <article>
                  <span>累计结余</span>
                  <strong>{ledgerScopeSummary.balance}</strong>
                </article>
                <article>
                  <span>收入</span>
                  <strong>{ledgerScopeSummary.income}</strong>
                </article>
                <article>
                  <span>支出</span>
                  <strong>{ledgerScopeSummary.expense}</strong>
                </article>
              </div>
            </section>
          ) : null}

          {deferredView === "categories" ? (
            <section className={`scope-summary-card${range === "all" ? " is-compact" : ""}`}>
              <ScopeControls
                range={range}
                onRangeChange={(nextRange) => {
                  const periods = data ? buildAccountingSnapshot(data, nextRange, nextRange === "all" ? "all" : nextRange === "year" ? data.latestMonth.slice(0, 4) : data.latestMonth, categoryFlow).periods : [];
                  setTabState(setRange, nextRange);
                  setTabState(setPeriodKey, periods[0]?.key || "all");
                }}
                periodKey={periodKey}
                onPeriodChange={(value) => setTabState(setPeriodKey, value)}
                periods={snapshot.periods}
                periodLabel={snapshot.periodLabel}
              />
              <div className="scope-summary-strip">
                <article>
                  <span>{snapshot.summaryLabel}</span>
                  <strong>{snapshot.summary.balance}</strong>
                </article>
                <article>
                  <span>收入</span>
                  <strong>{snapshot.summary.income}</strong>
                </article>
                <article>
                  <span>支出</span>
                  <strong>{snapshot.summary.expense}</strong>
                </article>
              </div>
            </section>
          ) : null}

          <CategoriesView
            isActive={deferredView === "categories"}
            categoryFlow={categoryFlow}
            onCategoryFlowChange={(value) => setTabState(setCategoryFlow, value)}
            category={category}
            secondaryCategories={category.secondary || []}
            activeCategoryDetail={activeCategoryDetail}
            categoryDetailGroups={categoryDetailGroups}
            onCategoryOpen={(item) =>
              setActiveCategoryDetail({
                title: item.title,
                flow: categoryFlow,
                isOther: item.title === "其他",
                categories: item.categories || [],
              })
            }
            onCategoryClose={() => setActiveCategoryDetail(null)}
            onCategoryRowClick={(row) => {
              setActiveCategoryDetail(null);
              setActiveLedgerEntry(toLedgerDraft(row));
              setIsLedgerCategoryPickerOpen(false);
            }}
          />

              <LedgerView
                isActive={deferredView === "ledger"}
                ledgerFilters={["全部", "收入", "支出"]}
                activeFilter={activeFilter}
                onFilterChange={(value) => setTabState(setActiveFilter, value)}
                ledgerScopeMode={ledgerScopeMode}
                isLedgerFilterOpen={isLedgerFilterOpen}
                onLedgerFilterChange={(nextOpen) => setTabState(setIsLedgerFilterOpen, nextOpen)}
                ledgerGroups={visibleLedgerGroups}
                scopedLedgerGroups={scopedLedgerGroups}
                range={range}
                onRangeChange={(nextRange) => {
                  const periods = data ? buildAccountingSnapshot(data, nextRange, nextRange === "all" ? "all" : nextRange === "year" ? data.latestMonth.slice(0, 4) : data.latestMonth, categoryFlow).periods : [];
                  setTabState(setRange, nextRange);
                  setTabState(setPeriodKey, periods[0]?.key || "all");
                }}
                periodKey={periodKey}
                onPeriodChange={(value) => setTabState(setPeriodKey, value)}
                periods={snapshot.periods}
                isLedgerBatchEditMode={isLedgerBatchEditMode}
                selectedLedgerRowIds={selectedLedgerRowIds}
                ledgerBatchEditMessage={isLedgerBatchEditMode ? saveMessage : ""}
                allVisibleLedgerRowsSelected={
                  Boolean(visibleLedgerRows.length) &&
                  selectedLedgerRowIds.length === visibleLedgerRows.length
                }
                onLedgerBatchModeToggle={() => {
                  setIsLedgerBatchEditMode((current) => {
                    const next = !current;
                    if (!next) {
                      setSelectedLedgerRowIds([]);
                      setActiveLedgerBatchDraft(null);
                      setIsLedgerBatchCategoryPickerOpen(false);
                      setSaveMessage("");
                      }
                      return next;
                    });
                  }}
                onLedgerBatchSelectAll={(rows = visibleLedgerRows) => {
                  setSaveMessage("");
                  if (!rows.length) return;
                  const rowTypes = new Set(rows.map((row) => row.type));
                  if (rowTypes.size > 1) {
                    setSaveMessage("请先切到收入或支出后再全选。");
                    return;
                  }
                  const rowIds = rows.map((row) => row.id);
                  setSelectedLedgerRowIds((current) => {
                    const allSelected = rowIds.every((id) => current.includes(id));
                    if (allSelected) {
                      return current.filter((id) => !rowIds.includes(id));
                    }
                    return [...new Set([...current, ...rowIds])];
                  });
                }}
                onLedgerBatchRowToggle={(row) => {
                  setSaveMessage("");
                  setSelectedLedgerRowIds((current) => {
                    if (current.includes(row.id)) {
                      const next = current.filter((item) => item !== row.id);
                      if (!next.length) {
                        setActiveLedgerBatchDraft(null);
                        setIsLedgerBatchCategoryPickerOpen(false);
                      }
                      return next;
                    }
                    if (current.length) {
                      const firstSelected = visibleLedgerRows.find((item) => item.id === current[0]);
                      if (firstSelected && firstSelected.type !== row.type) {
                        setSaveMessage("批量修改一次只能选择同为收入或同为支出的流水。");
                        return current;
                      }
                    }
                    return [...current, row.id];
                  });
                }}
                onLedgerBatchEditOpen={() => {
                  if (!selectedLedgerRows.length) return;
                  setActiveLedgerBatchDraft((current) => current || createLedgerBatchDraft(selectedLedgerRows[0].type));
                }}
                onLedgerBatchDelete={deleteSelectedLedgerRows}
                correctionCount={correctionSuggestions?.length || 0}
            onCorrectionOpen={() => {
              setCorrectionSuggestions(
                buildLedgerCorrectionSuggestions(snapshot.currentRows || [], snapshot.historyRows || []).filter(
                  (item) =>
          !hasHandledCorrectionWithLegacy(ignoredCorrectionKeys, item) &&
          !hasHandledCorrectionWithLegacy(acceptedCorrectionKeys, item) &&
                    !acceptedCorrectionKeys.includes(`${item.rowKey}|${item.currentChoiceKey}`),
                ),
              );
              setIsCorrectionPanelOpen(true);
            }}
            onCorrectionPrepare={() =>
              setCorrectionSuggestions(
                buildLedgerCorrectionSuggestions(snapshot.currentRows || [], snapshot.historyRows || []).filter(
                  (item) =>
          !hasHandledCorrectionWithLegacy(ignoredCorrectionKeys, item) &&
          !hasHandledCorrectionWithLegacy(acceptedCorrectionKeys, item) &&
                    !acceptedCorrectionKeys.includes(`${item.rowKey}|${item.currentChoiceKey}`),
                ),
              )
            }
            onRowDelete={deleteLedgerRow}
            onRowClick={(row) => {
              setActiveLedgerEntry(toLedgerDraft(row));
              setIsLedgerCategoryPickerOpen(false);
            }}
            correctionSuggestions={correctionSuggestions}
            isCorrectionPanelOpen={isCorrectionPanelOpen}
            onCorrectionDismiss={(items) =>
              setCorrectionSuggestions((current) => {
                const suggestionIds = new Set(items.map((item) => item.suggestionId));
                const suggestionKeys = items
                  .flatMap((item) => [
                    item.suggestionKey,
                    item.rowKey,
                    `${item.rowKey}|${item.currentChoiceKey}`,
                    `${item.rowKey}|${item.suggestedChoiceKey}`,
                  ])
                  .filter(Boolean);
                if (suggestionKeys.length) {
                  setIgnoredCorrectionKeys((existing) => [
                    ...existing,
                    ...suggestionKeys.filter((key) => !existing.includes(key)),
                  ]);
                }
                return current?.filter((item) => !suggestionIds.has(item.suggestionId)) || [];
              })
            }
            onCorrectionClose={() => setIsCorrectionPanelOpen(false)}
            onCorrectionManualEdit={(item) => {
              setIsCorrectionPanelOpen(false);
              setShouldRefreshCorrections(true);
                setActiveLedgerEntry(toLedgerDraft({
                  ...item,
                  type: item.current.type,
                  category: item.current.category,
                  subcategory: item.current.subcategory,
                  account: item.current.account,
                  financialAccount: item.financialAccount || "",
                  transactionNo: item.transactionNo || "",
                  note: item.note || "",
                }));
              setIsLedgerCategoryPickerOpen(false);
            }}
            onCorrectionApply={async (items) => {
              const manualItems = items.filter((item) => item.source === "manual");
              const ledgerItems = items.filter((item) => item.source !== "manual");

              for (const item of manualItems) {
                const success = await updateManualEntry(item.id, {
                  id: item.id,
                  type: item.suggested.type,
                  amount: toUnsignedAmountString(item.amount),
                  merchant: item.merchant,
                  account: item.suggested.account,
                  financialAccount: item.financialAccount || "",
                  category: item.suggested.category,
                  subcategory: item.suggested.subcategory,
                  transactionNo: item.transactionNo || "",
                  note: item.note || "",
                  datetime: toDatetimeLocalValue(item.dateTime),
                  savedAt: new Date().toISOString(),
                  scope: snapshot.periodLabel,
                  autoBookkeepingEnabled: Boolean(item.autoBookkeepingEnabled),
                  autoBookkeepingCycle: item.autoBookkeepingCycle || "",
                  autoBookkeepingTime: item.autoBookkeepingTime || "",
                });
                if (!success) return false;
              }

              if (ledgerItems.length) {
                const nextOverrides = { ...ledgerOverrides };
                ledgerItems.forEach((item) => {
                  nextOverrides[item.id] = normalizeLocalLedgerOverride({
                    type: item.suggested.type,
                    merchant: item.merchant,
                    account: item.suggested.account,
                    financialAccount: item.financialAccount || "",
                    category: item.suggested.category,
                    subcategory: item.suggested.subcategory,
                    transactionNo: item.transactionNo || "",
                    note: item.note || "",
                    dateTime: item.dateTime,
                    amount: item.amount,
                    deleted: false,
                  });
                });
                setLedgerOverrides(nextOverrides);
              }

              setAcceptedCorrectionKeys((existing) => {
                const next = [...existing];
                items.forEach((item) => {
                  const acceptedChoiceKey = `${item.rowKey}|${item.suggestedChoiceKey}`;
                  if (!next.includes(acceptedChoiceKey)) {
                    next.push(acceptedChoiceKey);
                  }
                });
                return next;
              });
              setCorrectionSuggestions((current) => {
                const suggestionIds = new Set(items.map((item) => item.suggestionId));
                return current?.filter((entry) => !suggestionIds.has(entry.suggestionId)) || [];
              });
              return true;
            }}
          />

          <CaptureView
            isActive={deferredView === "capture"}
            captureDraft={captureDraft}
            captureOptions={captureOptions}
            captureTemplates={captureTemplates}
            onCaptureDraftChange={(field, value) => {
              setCaptureDraft((current) => {
                return { ...current, [field]: value };
              });
            }}
            activePicker={activePicker}
            onPickerOpen={(picker) => setActivePicker(picker)}
            onPickerClose={() => setActivePicker("")}
            onCategorySelect={(item) => {
              setCaptureDraft((current) => ({
                ...current,
                category: item.category,
                subcategory: item.subcategory,
                categoryPath: item.path,
              }));
              setRecentCategories((current) => ({
                ...current,
                [captureDraft.type]: [item.path, ...((current[captureDraft.type] || []).filter((path) => path !== item.path))].slice(0, 8),
              }));
              setActivePicker("");
            }}
            onMerchantSelect={(value) => {
              setCaptureDraft((current) => ({ ...current, merchant: value }));
              setActivePicker("");
            }}
            onAccountSelect={(value) => {
              setCaptureDraft((current) => ({ ...current, account: value }));
              setActivePicker("");
            }}
            onTypeChange={(value) => {
              const nextOptions = captureOptions.categoriesByType[value] || {
                recentCategoryOptions: [],
                groupedCategoryOptions: [],
              };
              const fallback =
                nextOptions.recentCategoryOptions[0] || nextOptions.groupedCategoryOptions[0]?.options[0] || null;

              setCaptureDraft((current) => ({
                ...current,
                type: value,
                category: fallback?.category || "",
                subcategory: fallback?.subcategory || "",
                categoryPath: fallback?.path || "",
              }));
            }}
            onTemplateSelect={(template) => {
              const now = new Date();
              const nextDatetime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
                now.getDate(),
              ).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
              const nextDraft = toLedgerDraft({
                id: template.id,
                source: "manual",
                type: template.type,
                amount: template.amount,
                merchant: template.merchant,
                account: template.account,
                financialAccount: template.financialAccount,
                category: template.category,
                subcategory: template.subcategory,
                transactionNo: "",
                note: template.note,
                dateTime: toDateTimeString(nextDatetime),
                autoBookkeepingEnabled: false,
                autoBookkeepingCycle: template.autoBookkeepingCycle,
                autoBookkeepingTime: template.autoBookkeepingTime,
              });
              setCaptureDraft(nextDraft);
              if (template.categoryPath) {
                setRecentCategories((current) => ({
                  ...current,
                  [template.type]: [
                    template.categoryPath,
                    ...((current[template.type] || []).filter((path) => path !== template.categoryPath)),
                  ].slice(0, 8),
                }));
              }
              setSaveMessage("");
            }}
            onTemplateUpdate={async (templateId, nextTemplate) => {
              const currentTemplate = manualEntries.find((item) => item.id === templateId);
              if (!currentTemplate) return false;
              const editedAt = new Date();
              const nextCycle = nextTemplate.autoBookkeepingCycle || currentTemplate.autoBookkeepingCycle || "daily";
              const nextTime = nextTemplate.autoBookkeepingTime || currentTemplate.autoBookkeepingTime || "09:00";
              const nextStart = getNextRecurringStart(
                {
                  datetime: currentTemplate.datetime,
                  autoBookkeepingCycle: nextCycle,
                  autoBookkeepingTime: nextTime,
                },
                editedAt,
              );
              setManualEntries((current) => {
                const remaining = current.filter((item) => item.id !== templateId);
                return [
                  normalizeLocalManualEntry({
                    ...currentTemplate,
                    id: createLocalEntryId(),
                    type: nextTemplate.type || currentTemplate.type,
                    amount: String(nextTemplate.amount || "").replace(/,/g, ""),
                    merchant: nextTemplate.merchant || "",
                    account: nextTemplate.account || "",
                    financialAccount: nextTemplate.financialAccount || "",
                    category: nextTemplate.category || "",
                    subcategory: nextTemplate.subcategory || "",
                    note: nextTemplate.note || "",
                    datetime: nextStart || currentTemplate.datetime,
                    savedAt: editedAt.toISOString(),
                    templateOnly: true,
                    autoBookkeepingEnabled: true,
                    autoBookkeepingCycle: nextCycle,
                    autoBookkeepingTime: nextTime,
                    autoBookkeepingUntil: "",
                  }),
                  normalizeLocalManualEntry({
                    ...currentTemplate,
                    savedAt: editedAt.toISOString(),
                    autoBookkeepingUntil: editedAt.toISOString(),
                  }),
                  ...remaining,
                ];
              });
              setSaveMessage("已更新模板，历史自动流水保持不变。");
              return true;
            }}
            onTemplateDelete={async (templateId) => {
              setManualEntries((current) => current.filter((item) => item.id !== templateId));
              setSaveMessage("已删除模板。");
              return true;
            }}
            onSubmit={handleCaptureSubmit}
            saveMessage={saveMessage}
            billImportSource={billImportSource}
            meituanImportPreview={meituanImportPreview}
            meituanImportSummary={meituanImportSummary}
            meituanImportMessage={meituanImportMessage}
            isMeituanImporting={isMeituanImporting}
            onBillImportSourceChange={setBillImportSource}
            onMeituanImportFile={handleMeituanImportFile}
            onMeituanImportCommit={handleMeituanImportCommit}
            onMeituanImportCurrentPageCommit={handleMeituanImportCurrentPageCommit}
            onMeituanPreviewPick={handleMeituanPreviewPick}
            onCategoryCreate={(type, item) => {
              setCustomCategories((current) => ({
                ...current,
                [type]: [item, ...((current[type] || []).filter((entry) => entry.path !== item.path))],
              }));
              setRecentCategories((current) => ({
                ...current,
                [type]: [item.path, ...((current[type] || []).filter((path) => path !== item.path))].slice(0, 8),
              }));
            }}
            onCategoryDelete={(type, path) => {
              setCustomCategories((current) => ({
                ...current,
                [type]: (current[type] || []).filter((item) => item.path !== path),
              }));
              setRecentCategories((current) => ({
                ...current,
                [type]: (current[type] || []).filter((itemPath) => itemPath !== path),
              }));
            }}
          />

          <MyView
            isActive={deferredView === "my"}
            themeOptions={themeOptions}
            activeTheme={theme}
            onThemeChange={(value) => setTheme(value)}
            syncProvider={syncProvider}
            onSyncProviderChange={setSyncProvider}
            onedriveAccount={onedriveAccount}
            onedriveStatusMessage={onedriveStatusMessage}
            isOnedriveBusy={isOnedriveBusy}
            onOnedriveLogin={handleOnedriveLogin}
            onOnedriveLogout={handleOnedriveLogout}
            onUploadToOnedrive={handleUploadToOnedrive}
            onDownloadFromOnedrive={handleDownloadFromOnedrive}
            backupSummary={backupSummary}
            backupStatusMessage={backupStatusMessage}
            onExportBackup={handleExportLocalBackup}
            onImportBackup={handleImportLocalBackup}
            onBack={() => setTabState(setActiveView, "overview")}
          />

            {activeLedgerEntry ? (
              <LedgerEditSheet
              draft={activeLedgerEntry}
              options={captureOptions}
              onChange={(field, value) => {
                setActiveLedgerEntry((current) => {
                  if (!current) return current;
                  if (field === "type") {
                    const nextOptions = captureOptions.categoriesByType[value] || {
                      recentCategoryOptions: [],
                      groupedCategoryOptions: [],
                    };
                    const fallback =
                      nextOptions.recentCategoryOptions[0] || nextOptions.groupedCategoryOptions[0]?.options[0] || null;
                    return {
                      ...current,
                      type: value,
                      category: fallback?.category || current.category,
                      subcategory: fallback?.subcategory || current.subcategory,
                      categoryPath: fallback?.path || current.categoryPath,
                    };
                  }
                  return { ...current, [field]: value };
                });
              }}
              onClose={() => {
                setActiveLedgerEntry(null);
                setIsLedgerCategoryPickerOpen(false);
              }}
              onSave={async () => {
                if (!activeLedgerEntry) return;
                const override = {
                  type: activeLedgerEntry.type,
                  merchant: activeLedgerEntry.merchant,
                  account: activeLedgerEntry.account,
                  financialAccount: activeLedgerEntry.financialAccount || "",
                  category: activeLedgerEntry.category,
                  subcategory: activeLedgerEntry.subcategory,
                  transactionNo: activeLedgerEntry.transactionNo || "",
                  note: activeLedgerEntry.note,
                  dateTime: toDateTimeString(activeLedgerEntry.datetime),
                  amount: toSignedAmountString(activeLedgerEntry.amount, activeLedgerEntry.type),
                  deleted: false,
                };
                const success =
                  activeLedgerEntry.source === "manual"
                      ? await updateManualEntry(activeLedgerEntry.id, {
                          id: activeLedgerEntry.id,
                          type: activeLedgerEntry.type,
                          amount: toUnsignedAmountString(activeLedgerEntry.amount),
                        merchant: activeLedgerEntry.merchant,
                        account: activeLedgerEntry.account,
                        financialAccount: activeLedgerEntry.financialAccount || "",
                        category: activeLedgerEntry.category,
                        subcategory: activeLedgerEntry.subcategory,
                        transactionNo: activeLedgerEntry.transactionNo || "",
                          note: activeLedgerEntry.note,
                          datetime: activeLedgerEntry.datetime,
                          savedAt: new Date().toISOString(),
                          scope: snapshot.periodLabel,
                          autoBookkeepingEnabled: Boolean(activeLedgerEntry.autoBookkeepingEnabled),
                          autoBookkeepingCycle: activeLedgerEntry.autoBookkeepingCycle || "",
                          autoBookkeepingTime: activeLedgerEntry.autoBookkeepingTime || "",
                        })
                    : await saveLedgerOverride(activeLedgerEntry.sourceId || activeLedgerEntry.id, override);
                if (!success) return;
                setActiveLedgerEntry(null);
                setIsLedgerCategoryPickerOpen(false);
              }}
              onDelete={async () => {
                if (!activeLedgerEntry) return;
                await deleteLedgerRow({
                  ...activeLedgerEntry,
                  dateTime: toDateTimeString(activeLedgerEntry.datetime),
                  amount: toSignedAmountString(activeLedgerEntry.amount, activeLedgerEntry.type),
                });
                setActiveLedgerEntry(null);
                setIsLedgerCategoryPickerOpen(false);
              }}
              isCategoryPickerOpen={isLedgerCategoryPickerOpen}
              onCategoryPickerOpen={() => setIsLedgerCategoryPickerOpen(true)}
              onCategoryPickerClose={() => setIsLedgerCategoryPickerOpen(false)}
              onCategorySelect={(item) => {
                setActiveLedgerEntry((current) =>
                  current
                    ? {
                        ...current,
                        category: item.category,
                        subcategory: item.subcategory,
                        categoryPath: item.path,
                      }
                    : current,
                );
                setRecentCategories((current) => ({
                  ...current,
                  [activeLedgerEntry.type]: [item.path, ...((current[activeLedgerEntry.type] || []).filter((path) => path !== item.path))].slice(0, 8),
                }));
                setIsLedgerCategoryPickerOpen(false);
              }}
              onCategoryCreate={(type, item) => {
                setCustomCategories((current) => ({
                  ...current,
                  [type]: [item, ...((current[type] || []).filter((entry) => entry.path !== item.path))],
                }));
                setRecentCategories((current) => ({
                  ...current,
                  [type]: [item.path, ...((current[type] || []).filter((path) => path !== item.path))].slice(0, 8),
                }));
              }}
              onCategoryDelete={(type, path) => {
                setCustomCategories((current) => ({
                  ...current,
                  [type]: (current[type] || []).filter((item) => item.path !== path),
                }));
                setRecentCategories((current) => ({
                  ...current,
                  [type]: (current[type] || []).filter((itemPath) => itemPath !== path),
                }));
              }}
              />
            ) : null}
          {activeLedgerBatchDraft ? (
            <LedgerBatchEditSheet
              draft={activeLedgerBatchDraft}
              options={captureOptions}
              selectedCount={selectedLedgerRows.length}
              onChange={(field, value) => {
                setActiveLedgerBatchDraft((current) => (current ? { ...current, [field]: value } : current));
              }}
              onClose={() => {
                setActiveLedgerBatchDraft(null);
                setIsLedgerBatchCategoryPickerOpen(false);
              }}
              onSave={applyLedgerBatchEdit}
              isCategoryPickerOpen={isLedgerBatchCategoryPickerOpen}
              onCategoryPickerOpen={() => setIsLedgerBatchCategoryPickerOpen(true)}
              onCategoryPickerClose={() => setIsLedgerBatchCategoryPickerOpen(false)}
              onCategorySelect={(item) => {
                setActiveLedgerBatchDraft((current) =>
                  current
                    ? {
                        ...current,
                        category: item.category,
                        subcategory: item.subcategory,
                        categoryPath: item.path,
                      }
                    : current,
                );
                setRecentCategories((current) => ({
                  ...current,
                  [activeLedgerBatchDraft.type]: [
                    item.path,
                    ...((current[activeLedgerBatchDraft.type] || []).filter((path) => path !== item.path)),
                  ].slice(0, 8),
                }));
                setIsLedgerBatchCategoryPickerOpen(false);
              }}
              onCategoryCreate={(type, item) => {
                setCustomCategories((current) => ({
                  ...current,
                  [type]: [item, ...((current[type] || []).filter((entry) => entry.path !== item.path))],
                }));
                setRecentCategories((current) => ({
                  ...current,
                  [type]: [item.path, ...((current[type] || []).filter((path) => path !== item.path))].slice(0, 8),
                }));
              }}
              onCategoryDelete={(type, path) => {
                setCustomCategories((current) => ({
                  ...current,
                  [type]: (current[type] || []).filter((item) => item.path !== path),
                }));
                setRecentCategories((current) => ({
                  ...current,
                  [type]: (current[type] || []).filter((itemPath) => itemPath !== path),
                }));
              }}
            />
          ) : null}

          {activeMeituanPreviewEntry ? (
            <LedgerEditSheet
              draft={activeMeituanPreviewEntry}
              options={captureOptions}
              onChange={handleMeituanPreviewDraftChange}
              onClose={() => {
                setActiveMeituanPreviewEntry(null);
                setIsMeituanPreviewCategoryPickerOpen(false);
              }}
              onSave={handleMeituanPreviewSave}
              isCategoryPickerOpen={isMeituanPreviewCategoryPickerOpen}
              onCategoryPickerOpen={() => setIsMeituanPreviewCategoryPickerOpen(true)}
              onCategoryPickerClose={() => setIsMeituanPreviewCategoryPickerOpen(false)}
              onCategorySelect={(option) => {
                setActiveMeituanPreviewEntry((current) =>
                  current
                    ? {
                        ...current,
                        category: option.category,
                        subcategory: option.subcategory,
                        categoryPath: option.path,
                      }
                    : current,
                );
                setIsMeituanPreviewCategoryPickerOpen(false);
              }}
              onCategoryCreate={(type, item) => {
                setCustomCategories((current) => ({
                  ...current,
                  [type]: [item, ...((current[type] || []).filter((entry) => entry.path !== item.path))],
                }));
                setRecentCategories((current) => ({
                  ...current,
                  [type]: [item.path, ...((current[type] || []).filter((path) => path !== item.path))].slice(0, 8),
                }));
                setActiveMeituanPreviewEntry((current) =>
                  current
                    ? {
                        ...current,
                        category: item.category,
                        subcategory: item.subcategory,
                        categoryPath: item.path,
                      }
                    : current,
                );
                setIsMeituanPreviewCategoryPickerOpen(false);
              }}
              onCategoryDelete={(type, path) => {
                setCustomCategories((current) => ({
                  ...current,
                  [type]: (current[type] || []).filter((entry) => entry.path !== path),
                }));
                setRecentCategories((current) => ({
                  ...current,
                  [type]: (current[type] || []).filter((entry) => entry !== path),
                }));
              }}
              title="修改待导入流水"
              saveLabel="确认待导入信息"
            />
          ) : null}

        </div>
        <nav aria-label="记账主视图">
          <ViewTabs
            activeView={activeView}
            onChange={(value) => setTabState(setActiveView, value)}
            views={views}
            className="bottom-nav"
            buttonClassName="bottom-nav-item"
          />
        </nav>
      </section>
    </main>
  );
}

export default App;

function buildLegacyCorrectionBase(item) {
  return [
    item.dateTime || "",
    item.account || "",
    Number(item.amount ?? 0).toFixed(2),
    item.merchant || "",
    item.note || "",
  ].join("|");
}

function buildLegacyCorrectionSuggestedKey(item) {
  return `${buildLegacyCorrectionBase(item)}|${item.currentChoiceKey || ""}|${item.suggestedChoiceKey || ""}`;
}

function buildLegacyCorrectionCurrentKey(item) {
  return `${buildLegacyCorrectionBase(item)}|${item.currentChoiceKey || ""}`;
}

function matchesLegacyCorrectionKey(key, item) {
  const amountText = Number(item.amount ?? 0).toFixed(2);
  const signedAmountText =
    item.type === "income" ? `+${amountText}` : `-${amountText}`;
  const merchantOrNote = [item.merchant, item.note].filter(Boolean);
  return (
    !!key &&
    key.includes(item.dateTime || "") &&
    key.includes(item.account || "") &&
    (key.includes(signedAmountText) || key.includes(amountText)) &&
    merchantOrNote.some((text) => key.includes(text))
  );
}

function hasHandledCorrectionWithLegacy(keys, item) {
  const mergedKeys = [
    ...keys,
    ...readCorrectionMemoryKeys("accounting-correction-ignore"),
    ...readCorrectionMemoryKeys("accounting-correction-ignore-v2"),
    ...readCorrectionMemoryKeys("accounting-correction-ignore-v3"),
    ...readCorrectionMemoryKeys("accounting-correction-ignore-v4"),
    ...readCorrectionMemoryKeys("accounting-correction-accept"),
    ...readCorrectionMemoryKeys("accounting-correction-accept-v2"),
    ...readCorrectionMemoryKeys("accounting-correction-accept-v3"),
    ...readCorrectionMemoryKeys("accounting-correction-accept-v4"),
  ];
  return (
    hasHandledCorrection(mergedKeys, item) ||
    mergedKeys.includes(buildLegacyCorrectionSuggestedKey(item)) ||
    mergedKeys.includes(buildLegacyCorrectionCurrentKey(item)) ||
    mergedKeys.some((key) => matchesLegacyCorrectionKey(key, item))
  );
}

function readCorrectionMemoryKeys(storageKey) {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
