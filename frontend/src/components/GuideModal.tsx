import { useEffect } from "react";
import { Download, FileText, HelpCircle, Search, UserPlus, X } from "lucide-react";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Concise 4-step usage guide modal for students, faculty, and first-time visitors.
 */
export function GuideModal({ open, onClose }: GuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-lg space-y-4 dark:border-slate-800 dark:bg-slate-900"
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
              <h2 id="guide-modal-title" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Foydalanish yo‘riqnomasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ADTI Startap Atlas — 4 ta oddiy qadamda
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ol className="space-y-2.5 text-[13px] sm:text-sm text-slate-700 dark:text-slate-300">
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 dark:border-slate-800 dark:bg-slate-800/70">
            <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">1. O‘z yo‘nalishingizdagi startapni toping</div>
              <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                Qidiruvga sohaning nomini yozing (<em>paxta, avto, quyosh, tibbiyot</em>) yoki{" "}
                <strong>“Filtrlar”</strong> tugmasi orqali o‘z mutaxassisligingiz va startap bosqichiga qarab saralang.
              </p>
            </div>
          </li>

          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 dark:border-slate-800 dark:bg-slate-800/70">
            <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">2. Tahlilni o‘qing va A4 PDF yuklab oling</div>
              <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                Har bir loyihada <strong>“To‘liq tahlil”</strong> ni bosib <em>Muammo</em>, <em>Yechim</em>,{" "}
                <em>G‘oya</em> va rasmiy saytini ko‘ring. <strong>“A4 PDF”</strong> tugmasi dars uchun 1 varoq chop etishga tayyor shakl beradi.
              </p>
            </div>
          </li>

          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 dark:border-slate-800 dark:bg-slate-800/70">
            <Download className="h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">3. Telefonga ilova sifatida o‘rnating</div>
              <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                Sahifa pastidagi <strong>“Telefonga o‘rnatish”</strong> tugmasini bosing — Android’da darhol ilova bo‘lib o‘rnatiladi, iPhone Safari’da{" "}
                <em>Ulashish → Bosh ekranga qo‘shish</em> tanlanadi.
              </p>
            </div>
          </li>

          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 dark:border-slate-800 dark:bg-slate-800/70">
            <UserPlus className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">4. ADTI Startaplar klubiga a’zo bo‘ling</div>
              <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                Ko‘k <strong>“Ro‘yxatdan o‘tish”</strong> tugmasi orqali ADTI Startaplar klubiga ro‘yxatdan o‘ting va jamoaga qo‘shiling.
              </p>
            </div>
          </li>
        </ol>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <HelpCircle className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>Istalgan vaqt yuqoridagi “Yo‘riqnoma” orqali ochishingiz mumkin</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors duration-100"
          >
            Tushunarli
          </button>
        </div>
      </div>
    </div>
  );
}
