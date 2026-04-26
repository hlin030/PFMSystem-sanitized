import React from "react";
import ReactDOM from "react-dom/client";
import "./polyfills";
import "./styles.css";
import App from "./App";

const CURRENT_PWA_CACHE_NAME = "accounting-pwa-v72";

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    let hasReloadedForUpdate = false;

    if ("caches" in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith("accounting-pwa-") && key !== CURRENT_PWA_CACHE_NAME)
              .map((key) => caches.delete(key)),
          ),
        )
        .catch(() => {});
    }

    const reloadForUpdatedController = () => {
      if (hasReloadedForUpdate) return;
      hasReloadedForUpdate = true;
      window.location.reload();
    };

    const promoteWaitingWorker = (registration) => {
      if (registration?.waiting) {
        registration.waiting.postMessage({ type: "SKIP_WAITING" });
      }
    };

    const syncRegistration = (registration) => {
      if (!registration) return;
      promoteWaitingWorker(registration);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed") {
            promoteWaitingWorker(registration);
          }
        });
      });
    };

    const refreshServiceWorker = async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) return;
      syncRegistration(registration);
      await registration.update();
      promoteWaitingWorker(registration);
    };

    navigator.serviceWorker.addEventListener("controllerchange", reloadForUpdatedController);

    navigator.serviceWorker
      .register("/sw.js?v=72", { updateViaCache: "none" })
      .then((registration) => {
        syncRegistration(registration);
        return registration.update();
      })
      .catch(() => {});

    window.addEventListener("focus", () => {
      refreshServiceWorker().catch(() => {});
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshServiceWorker().catch(() => {});
      }
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
