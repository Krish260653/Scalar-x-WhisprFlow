"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  CheckCircle2,
  Copy,
  PlusCircle,
  Printer,
  Share2,
  Volume2,
} from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/catalog";
import type { SubmittedGrievance } from "@/types/grievance";

interface ReceiptCardProps {
  submission: SubmittedGrievance;
  onListenReceipt: () => void;
  onStartNew: () => void;
}

export function ReceiptCard({
  submission,
  onListenReceipt,
  onStartNew,
}: ReceiptCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const meta = SERVICE_CATEGORIES[submission.category];

  useEffect(() => {
    if (!canvasRef.current) return;
    const payload = JSON.stringify({
      ref: submission.id,
      dept: submission.departmentEn,
      loc: submission.location,
      status: submission.status,
    });
    QRCode.toCanvas(canvasRef.current, payload, {
      width: 112,
      margin: 1,
      color: { dark: "#141B29", light: "#FFFFFF" },
    }).catch(() => undefined);
  }, [submission]);

  const formattedDate = new Date(submission.createdAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const shareText = `JanSeva Voice Receipt\nTracking ID: ${submission.id}\nDepartment: ${submission.departmentEn}\nIssue: ${submission.summary}\nLocation: ${submission.location}\nExpected Resolution: ${meta.slaLabelEn}`;

  const handleWhatsAppShare = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Clipboard optional
      }
    }
    const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="print-only-card rounded-3xl border-2 border-[#157A55]/40 bg-white p-5 shadow-md">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#157A55] text-white">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#157A55]">
              शिकायत दर्ज हुई • Request Submitted
            </p>
            <h2 className="text-xl font-extrabold tracking-tight text-[#141B29]">
              {submission.id}
            </h2>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Verification QR code for ${submission.id}`}
          className="h-24 w-24 shrink-0 rounded-xl border border-[#E5E0D8] p-1"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-[#FAF8F4] p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            विभाग • Routed Department
          </p>
          <p className="mt-0.5 font-bold text-[#141B29]">
            {meta.emoji} {submission.departmentEn}
          </p>
          <p className="text-xs text-[#4A5568]">{submission.departmentHi}</p>
        </div>

        <div className="rounded-xl bg-[#FAF8F4] p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            अपेक्षित समाधान • Expected SLA
          </p>
          <p className="mt-0.5 font-bold text-[#157A55]">{meta.slaLabelEn}</p>
          <p className="text-xs text-[#4A5568]">{meta.slaLabelHi}</p>
        </div>
      </div>

      <dl className="mt-3 space-y-2 rounded-2xl border border-[#EFEAE2] p-3.5 text-sm">
        <div>
          <dt className="text-[11px] font-bold uppercase text-[#64748B]">
            समस्या • Issue
          </dt>
          <dd className="font-semibold text-[#141B29]">{submission.summary}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold uppercase text-[#64748B]">
            स्थान • Location
          </dt>
          <dd className="font-semibold text-[#141B29]">{submission.location}</dd>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <dt className="text-[11px] font-bold uppercase text-[#64748B]">
              नागरिक • Name
            </dt>
            <dd className="font-medium text-[#141B29]">
              {submission.citizenName}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase text-[#64748B]">
              मोबाइल • Mobile
            </dt>
            <dd className="font-medium text-[#141B29]">{submission.phone}</dd>
          </div>
        </div>
        <div className="pt-1 text-xs text-[#64748B]">
          Recorded: {formattedDate} • Status:{" "}
          <span className="font-semibold text-[#157A55]">
            {submission.status}
          </span>
        </div>
      </dl>

      <div className="no-print mt-4 space-y-2.5">
        <button
          type="button"
          onClick={onListenReceipt}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#172E4B]"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          रसीद नंबर सुनें • Listen to Receipt Aloud
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DFD8CE] bg-[#FAF8F4] px-3 py-2 text-xs font-bold text-[#141B29] transition hover:bg-[#EFEAE2]"
          >
            <Printer className="h-4 w-4 text-[#4A5568]" aria-hidden="true" />
            Print / PDF
          </button>

          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#157A55]/30 bg-[#F2FBF7] px-3 py-2 text-xs font-bold text-[#115E42] transition hover:bg-[#E2F6EC]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied & Opening
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                WhatsApp Share
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (navigator.clipboard) {
              await navigator.clipboard.writeText(submission.id);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          }}
          className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-semibold text-[#64748B] hover:text-[#141B29]"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Copy Tracking ID ({submission.id})
        </button>

        <button
          type="button"
          onClick={onStartNew}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#D95D24] bg-white px-4 py-2.5 text-sm font-bold text-[#B84312] transition hover:bg-[#FFF5F0]"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          नई शिकायत बोलें • File Another Request by Voice
        </button>
      </div>
    </section>
  );
}
