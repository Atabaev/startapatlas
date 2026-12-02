import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

/**
 * Footer PWA install button with native Android/Chrome prompt and iOS Safari fallback guide.
 */
export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const standaloneMatch = window.matchMedia?.("(display-mode: standalone)").matches;
    const iosStandalone = Boolean(
      (window.navigator as Navigator & { standalone?: boolean }).standalone
    );
    if (standaloneMatch || iosStandalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showGuide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowGuide(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [showGuide]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // Fallback to manual guide if browser rejects programmatic prompt
      }
    }
    setShowGuide(true);
  };

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Ilova o‘rnatilgan</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 active:bg-indigo-200 active:scale-[0.99] transition-colors duration-100 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Telefonga o‘rnatish</span>
      </button>

      {showGuide && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-lg space-y-4 dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={`${import.meta.env.BASE_URL}logo-mark.png`}
                  alt="ADTI Startap Atlas"
                  width={36}
                  height={36}
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div>
                  <h2 id="install-guide-title" className="text-base font-bold text-slate-900 dark:text-white">
                    Telefonga ilova sifatida o‘rnatish
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ADTI Startap Atlas asosiy ekranda alohida belgi bo‘lib chiqadi
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Yopish"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-[13px] text-slate-700 dark:text-slate-300">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Android (Google Chrome)</span>
                </div>
                <p className="leading-relaxed">
                  Brauzerning yuqori o‘ng burchagidagi <strong>⋮</strong> menyusini bosing va{" "}
                  <strong>“Ilovani o‘rnatish”</strong> (yoki <em>Bosh ekranga qo‘shish</em>) tugmasini tanlang.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Share className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <p className="leading-relaxed">
                  Pastdagi <strong>Ulashish (Share)</strong> belgisini bosing va ro‘yxatdan{" "}
                  <strong>“Bosh ekranga qo‘shish”</strong> (<em>Add to Home Screen</em>) ni tanlang.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors duration-100"
            >
              Tushunarli
            </button>
          </div>
        </div>
      )}
    </>
  );
}
