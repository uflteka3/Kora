import { useEffect, useState } from "react";
import { useStored } from "./storage";

let deferred: any = null;
const listeners = new Set<() => void>();
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferred = event;
  listeners.forEach((listener) => listener());
});

export function useInstall() {
  const [, refresh] = useState(0);
  const [dismissed, setDismissed] = useStored("kora.installDismissed", false);
  useEffect(() => {
    const listener = () => refresh((n) => n + 1);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return {
    available: !installed && !dismissed && (!!deferred || ios),
    hint: !deferred && ios ? "Dans Safari : Partager, puis « Sur l'écran d'accueil »." : "",
    dismiss: () => setDismissed(true),
    prompt: async () => {
      await deferred?.prompt();
      deferred = null;
      refresh((n) => n + 1);
    }
  };
}
