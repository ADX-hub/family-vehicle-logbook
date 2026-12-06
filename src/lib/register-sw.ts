/**
 * Registers the service worker that makes the app installable on Android.
 * Skipped in development and inside the Lovable editor preview (an iframe),
 * so the editor always shows fresh code.
 */
export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (!import.meta.env.PROD) return;
  if (window.self !== window.top) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Not installable this time; the app still works normally.
    });
  });
}
