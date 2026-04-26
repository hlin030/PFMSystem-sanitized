const DB_NAME = "accounting-local-v1";
const STORE_NAME = "accounting-state";
const MANUAL_ENTRIES_KEY = "manualEntries";
const LEDGER_OVERRIDES_KEY = "ledgerOverrides";

let dbPromise = null;

function canUseIndexedDb() {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDb() {
  if (!canUseIndexedDb()) {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(() => null);
  }
  return dbPromise;
}

async function readValue(key) {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result?.value);
    request.onerror = () => resolve(undefined);
  });
}

async function writeValue(key, value) {
  const db = await openDb();
  if (!db) return;
  await new Promise((resolve) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.put({ key, value });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => resolve();
    transaction.onabort = () => resolve();
  });
}

export async function loadAccountingLocalState(fallbacks = {}) {
  const fallbackManualEntries = Array.isArray(fallbacks.manualEntries) ? fallbacks.manualEntries : [];
  const fallbackLedgerOverrides =
    fallbacks.ledgerOverrides && typeof fallbacks.ledgerOverrides === "object" ? fallbacks.ledgerOverrides : {};

  const [manualEntries, ledgerOverrides] = await Promise.all([
    readValue(MANUAL_ENTRIES_KEY),
    readValue(LEDGER_OVERRIDES_KEY),
  ]);

  const resolvedManualEntries = Array.isArray(manualEntries) ? manualEntries : fallbackManualEntries;
  const resolvedLedgerOverrides =
    ledgerOverrides && typeof ledgerOverrides === "object" ? ledgerOverrides : fallbackLedgerOverrides;

  if (manualEntries === undefined && fallbackManualEntries.length) {
    writeValue(MANUAL_ENTRIES_KEY, fallbackManualEntries);
  }
  if (ledgerOverrides === undefined && Object.keys(fallbackLedgerOverrides).length) {
    writeValue(LEDGER_OVERRIDES_KEY, fallbackLedgerOverrides);
  }

  return {
    manualEntries: resolvedManualEntries,
    ledgerOverrides: resolvedLedgerOverrides,
  };
}

export function writeLocalManualEntries(items) {
  return writeValue(MANUAL_ENTRIES_KEY, Array.isArray(items) ? items : []);
}

export function writeLocalLedgerOverrides(items) {
  return writeValue(
    LEDGER_OVERRIDES_KEY,
    items && typeof items === "object" ? items : {},
  );
}
