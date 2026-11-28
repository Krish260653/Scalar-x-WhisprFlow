"use client";

import { useEffect } from "react";
import { Clock, MapPin, Volume2, X } from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/catalog";
import type { SubmittedGrievance } from "@/types/grievance";

interface SubmissionsDrawerProps {
  open: boolean;
  submissions: SubmittedGrievance[];
  onClose: () => void;
  onSpeakStatus: (item: SubmittedGrievance) => void;
}

export function SubmissionsDrawer({
  open,
  submissions,
  onClose,
  onSpeakStatus,
}: SubmissionsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Submitted Requests"
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#FAF8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#DFD8CE] bg-white px-4 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[#141B29]">
              मेरी शिकायतें • My Requests
            </h2>
            <p className="text-xs text-[#64748B]">
              Persisted civic receipts & live status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Requests"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3EFE8] text-[#141B29]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {submissions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#DFD8CE] bg-white p-6 text-center text-sm text-[#64748B]">
              Abhi koi shikayat darj nahi hui hai. Mic dabakar apni pehli
              shikayat bolein.
            </p>
          ) : (
            submissions.map((item) => {
              const meta = SERVICE_CATEGORIES[item.category];
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#DFD8CE] bg-white p-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold text-[#1E3A5F]">
                        {item.id}
                      </span>
                      <h3 className="mt-0.5 text-sm font-bold text-[#141B29]">
                        {meta.emoji} {item.summary}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                      {item.status}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#4A5568]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#D95D24]" />
                      {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                      {new Date(item.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-[#F1ECE4] pt-2">
                    <span className="text-[11px] font-semibold text-[#64748B]">
                      {item.departmentEn}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSpeakStatus(item)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE8] px-2.5 py-1 text-[11px] font-bold text-[#1E3A5F] hover:bg-[#E7E0D5]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Status Sunें
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
