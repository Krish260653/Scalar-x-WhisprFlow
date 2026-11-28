"use client";

import { CheckCircle2, Loader2, Mic } from "lucide-react";

interface ConfirmReadbackBannerProps {
  isSubmitting: boolean;
  onConfirmSubmit: () => void;
  onEditByVoice: () => void;
}

export function ConfirmReadbackBanner({
  isSubmitting,
  onConfirmSubmit,
  onEditByVoice,
}: ConfirmReadbackBannerProps) {
  return (
    <section className="no-print rounded-2xl border-2 border-[#157A55] bg-[#F2FBF7] p-4 shadow-sm">
      <div className="flex items-start gap-2.5">
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-[#157A55]"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-bold text-[#0F5239]">
            सभी जानकारी तैयार है • Ready to Submit
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-[#1B4D3A]">
            माइक दबाकर <strong>“हाँ भेज दो”</strong> बोलें, या नीचे दिए हरे बटन को
            दबाएं।
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onConfirmSubmit}
          disabled={isSubmitting}
          className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#157A55] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#116446] disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              जमा हो रहा है...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              हाँ, जमा करें • Confirm & Submit
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onEditByVoice}
          disabled={isSubmitting}
          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#157A55]/30 bg-white px-4 py-2 text-xs font-bold text-[#141B29] transition hover:bg-[#FAF8F4]"
        >
          <Mic className="h-4 w-4 text-[#D95D24]" aria-hidden="true" />
          कुछ बदलना है • Edit
        </button>
      </div>
    </section>
  );
}
