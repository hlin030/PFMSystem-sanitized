import { InteractionRequiredAuthError, PublicClientApplication } from "@azure/msal-browser";

const ONEDRIVE_CLIENT_ID = "d7d7c168-0527-4565-bdfe-c9d412d69794";
const ONEDRIVE_SCOPES = ["User.Read", "Files.ReadWrite.AppFolder"];
const ONEDRIVE_SYNC_FILE_NAME = "accounting-local-sync.json";
const ONEDRIVE_ACCOUNT_HINT_KEY = "accounting-onedrive-account-hint-v1";

let msalInstance = null;
let initializePromise = null;

function getRedirectUri() {
  if (typeof window === "undefined") return "/";
  if (window.location.protocol === "http:" && ["127.0.0.1", "localhost"].includes(window.location.hostname)) {
    return `http://localhost${window.location.port ? `:${window.location.port}` : ""}/accounting.html`;
  }
  if (window.location.origin === "https://booking-web.linhongshen1145.workers.dev") {
    return `${window.location.origin}/`;
  }
  return `${window.location.origin}/accounting`;
}

function getMsalInstance() {
  if (!msalInstance) {
    msalInstance = new PublicClientApplication({
      auth: {
        clientId: ONEDRIVE_CLIENT_ID,
        authority: "https://login.microsoftonline.com/common",
        redirectUri: getRedirectUri(),
      },
      cache: {
        cacheLocation: "localStorage",
        temporaryCacheLocation: "localStorage",
        storeAuthStateInCookie: true,
      },
    });
  }
  return msalInstance;
}

function readStoredAccountHint() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ONEDRIVE_ACCOUNT_HINT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredAccountHint(account) {
  if (typeof window === "undefined") return;
  if (!account?.homeAccountId && !account?.username) return;
  try {
    window.localStorage.setItem(
      ONEDRIVE_ACCOUNT_HINT_KEY,
      JSON.stringify({
        homeAccountId: account.homeAccountId || "",
        username: account.username || "",
      }),
    );
  } catch {}
}

function clearStoredAccountHint() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ONEDRIVE_ACCOUNT_HINT_KEY);
  } catch {}
}

function resolveStoredAccount(instance) {
  const hint = readStoredAccountHint();
  if (!hint) return null;
  return (
    instance.getAllAccounts().find((account) =>
      hint.homeAccountId
        ? account.homeAccountId === hint.homeAccountId
        : hint.username
          ? account.username === hint.username
          : false,
    ) || null
  );
}

function resolveActiveAccount(instance) {
  const account = instance.getActiveAccount() || resolveStoredAccount(instance) || instance.getAllAccounts()[0] || null;
  if (account) {
    instance.setActiveAccount(account);
    writeStoredAccountHint(account);
  }
  return account;
}

function resolveLogoutHint(account) {
  const loginHint =
    account?.idTokenClaims && typeof account.idTokenClaims === "object"
      ? account.idTokenClaims.login_hint
      : "";
  return typeof loginHint === "string" && loginHint ? loginHint : account?.username || "";
}

async function ensureInitialized() {
  if (!initializePromise) {
    const instance = getMsalInstance();
    initializePromise = (async () => {
      await instance.initialize();
      const result = await instance.handleRedirectPromise({ navigateToLoginRequestUrl: false });
      const account = result?.account || resolveActiveAccount(instance);
      if (account) {
        instance.setActiveAccount(account);
        writeStoredAccountHint(account);
      }
      return account || null;
    })().catch((error) => {
      initializePromise = null;
      throw error;
    });
  }
  return initializePromise;
}

function getRedirectStartPage() {
  if (typeof window === "undefined") return undefined;
  return window.location.href;
}

async function acquireOnedriveAccessToken() {
  const instance = getMsalInstance();
  await ensureInitialized();
  const account = resolveActiveAccount(instance);
  if (!account) {
    throw new Error("请先登录 OneDrive。");
  }
  try {
    const result = await instance.acquireTokenSilent({
      account,
      scopes: ONEDRIVE_SCOPES,
    });
    return result.accessToken;
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) {
      await instance.acquireTokenRedirect({
        account,
        scopes: ONEDRIVE_SCOPES,
        redirectStartPage: getRedirectStartPage(),
      });
      return "";
    }
    throw error;
  }
}

async function readGraphError(response) {
  const fallback = `OneDrive 请求失败：${response.status}`;
  try {
    const payload = await response.json();
    return payload?.error?.message || fallback;
  } catch {
    return fallback;
  }
}

async function getAppRootId(accessToken) {
  const response = await fetch("https://graph.microsoft.com/v1.0/me/drive/special/approot", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) {
    throw new Error(await readGraphError(response));
  }
  const item = await response.json();
  if (!item?.id) {
    throw new Error("OneDrive 应用目录初始化失败。");
  }
  return item.id;
}

function getSyncFileUrl(appRootId) {
  return `https://graph.microsoft.com/v1.0/me/drive/items/${appRootId}:/${ONEDRIVE_SYNC_FILE_NAME}:/content`;
}

export async function initializeOnedriveAuth() {
  return ensureInitialized();
}

export async function loginToOnedrive() {
  const instance = getMsalInstance();
  await ensureInitialized();
  await instance.loginRedirect({
    scopes: ONEDRIVE_SCOPES,
    redirectStartPage: getRedirectStartPage(),
  });
  return null;
}

export async function logoutFromOnedrive() {
  const instance = getMsalInstance();
  await ensureInitialized();
  const account = resolveActiveAccount(instance);
  const logoutHint = resolveLogoutHint(account);
  clearStoredAccountHint();
  instance.setActiveAccount(null);
  await instance.logoutRedirect({
    account,
    logoutHint: logoutHint || undefined,
    postLogoutRedirectUri: getRedirectUri(),
  });
}

export async function uploadBackupToOnedrive(payload) {
  const accessToken = await acquireOnedriveAccessToken();
  if (!accessToken) return null;
  const appRootId = await getAppRootId(accessToken);
  const response = await fetch(getSyncFileUrl(appRootId), {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload, null, 2),
  });
  if (!response.ok) {
    throw new Error(await readGraphError(response));
  }
  const item = await response.json().catch(() => null);
  return item?.lastModifiedDateTime || new Date().toISOString();
}

export async function downloadBackupFromOnedrive() {
  const accessToken = await acquireOnedriveAccessToken();
  if (!accessToken) return null;
  const appRootId = await getAppRootId(accessToken);
  const response = await fetch(getSyncFileUrl(appRootId), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (response.status === 404) {
    throw new Error("OneDrive 应用目录里还没有账本同步文件。");
  }
  if (!response.ok) {
    throw new Error(await readGraphError(response));
  }
  return response.json();
}
