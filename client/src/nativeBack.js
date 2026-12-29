import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";

// Android hardware back button — native app only; the web build is untouched
// (Capacitor.isNativePlatform() is false on the web).
// Once a listener is registered Capacitor disables its default back handling,
// so every case is decided here:
// - outside a room: web history back, or exit the app at the root;
// - inside a room/game: onRequestExit() lets the app ask for confirmation first.
export function addNativeBackListener({ isInRoom, onRequestExit }) {
  if (!Capacitor.isNativePlatform()) return Promise.resolve(null);
  return CapApp.addListener("backButton", ({ canGoBack }) => {
    if (isInRoom()) {
      onRequestExit();
    } else if (canGoBack) {
      window.history.back();
    } else {
      CapApp.exitApp();
    }
  });
}

export function exitNativeApp() {
  if (Capacitor.isNativePlatform()) CapApp.exitApp();
}
