import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FilePlus2,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { UIStrings } from "../i18n";
import { CheckStatus, EvidenceRef, Finding, LocalizedItem } from "../types";

interface FindingCardProps {
  indexNumber: number;
  finding: Finding;
  localized?: LocalizedItem;
  prevStatus?: CheckStatus;
  showTechnicalMeta: boolean;
  onInspectEvidence: (ev: EvidenceRef, checkId: string) => void;
  onAttachMissing: () => void;
  onReplaceEvidenceDoc: (ev: EvidenceRef) => void;
  onSpeakFinding: (finding: Finding, localized?: LocalizedItem) => void;
  onAskAssistant: (checkId: string) => void;
  t: UIStrings;
}

const ACCENT_STYLES: Record<
  CheckStatus,
  {
    leftBorder: string;
    numBadge: string;
    badge: string;
    actionBox: string;
  }
> = {
  FIX: {
    leftBorder: "border-l-red-600 dark:border-l-red-500",
    numBadge:
      "bg-red-100 text-red-900 border-red-200 dark:bg-red-950/80 dark:text-red-200 dark:border-red-800",
    badge:
      "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800/80",
    actionBox:
      "bg-red-50/70 border-red-200/80 dark:bg-red-950/25 dark:border-red-900/50",
  },
  REVIEW: {
    leftBorder: "border-l-amber-500 dark:border-l-amber-400",
    numBadge:
      "bg-amber-100 text-amber-950 border-amber-200 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800",
    badge:
      "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/80",
    actionBox:
      "bg-amber-50/70 border-amber-200/80 dark:bg-amber-950/25 dark:border-amber-900/50",
  },
  PASS: {
    leftBorder: "border-l-emerald-600 dark:border-l-emerald-500",
    numBadge:
      "bg-emerald-100 text-emerald-950 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800",
    badge:
      "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/80",
    actionBox:
      "bg-slate-50 border-slate-200 dark:bg-[#101929] dark:border-slate-800",
  },
};

function StatusIcon({ status }: { status: CheckStatus }) {
  if (status === "FIX")
    return <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  if (status === "REVIEW")
    return <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
}

export function FindingCard({
  indexNumber,
  finding,
  localized,
  prevStatus,
  showTechnicalMeta,
  onInspectEvidence,
  onAttachMissing,
  onReplaceEvidenceDoc,
  onSpeakFinding,
  onAskAssistant,
  t,
}: FindingCardProps) {
  const accent = ACCENT_STYLES[finding.status];
  const statusChanged = prevStatus !== undefined && prevStatus !== finding.status;
  const primaryEvidence = finding.evidence[0];
  const formattedIndex = String(indexNumber).padStart(2, "0");

  return (
    <article
      className={`print-card rounded-xl border border-slate-200 dark:border-slate-800 border-l-4 ${accent.leftBorder} bg-white dark:bg-[#172235] p-5 space-y-4 shadow-sm transition-colors`}
    >
      {/* Card Header with Clear Sequential Outcome Numbering */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          {/* Numbered Outcome Badge */}
          <div
            aria-label={`Outcome ${indexNumber}`}
            className={`w-9 h-9 rounded-lg border font-bold text-sm flex items-center justify-center shrink-0 tabular-nums ${accent.numBadge}`}
          >
            {formattedIndex}
          </div>

          <div className="space-y-1.5 min-w-0">
            <h3 className="text-base sm:text-[1.05rem] font-bold text-slate-900 dark:text-white leading-snug">
              {localized?.title || finding.check_id}
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${accent.badge}`}
              >
                <StatusIcon status={finding.status} />
                <span>{t.statusLabels[finding.status]}</span>
              </span>

              {prevStatus && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    statusChanged
                      ? "bg-teal-50 text-teal-900 border-teal-300 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-700"
                      : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                  }`}
                >
                  {t.previousStatusLabel}: {t.statusLabels[prevStatus]} →{" "}
                  {t.newStatusLabel}: {t.statusLabels[finding.status]}
                </span>
              )}

              {showTechnicalMeta && (
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {finding.check_id}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Controls: Ask Guidance + Audio + Official Guidelines */}
        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAskAssistant(finding.check_id)}
            className={`min-h-[34px] px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
              finding.status !== "PASS"
                ? "border-tealbrand-600/70 dark:border-teal-500/70 bg-teal-50/90 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-tealbrand-800 dark:text-teal-200"
                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-tealbrand-600 dark:text-teal-400 shrink-0" />
            <span>{t.askCardBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => onSpeakFinding(finding, localized)}
            title={t.listenCardBtn}
            aria-label={t.listenCardBtn}
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 text-xs"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>

          <a
            href={finding.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 text-xs font-semibold text-tealbrand-700 dark:text-teal-300"
          >
            <span>{t.officialSourceLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Readable Explanation */}
      <p className="text-sm sm:text-[0.94rem] text-slate-700 dark:text-slate-200 leading-relaxed">
        {localized?.explanation || finding.observed}
      </p>

      {/* Found vs Requirement — Clean Sentence-Case Civic Layout (No Harsh All-Caps Glare) */}
      <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
        <div className="rounded-lg bg-slate-50 dark:bg-[#101929] border border-slate-200/90 dark:border-slate-800 p-3.5 space-y-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            {t.observedLabel}
          </span>
          <span className="text-slate-900 dark:text-slate-100 font-medium block leading-snug">
            {finding.observed}
          </span>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-[#101929] border border-slate-200/90 dark:border-slate-800 p-3.5 space-y-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
            {t.expectedLabel}
          </span>
          <span className="text-slate-900 dark:text-slate-100 font-medium block leading-snug">
            {finding.expected}
          </span>
        </div>
      </div>

      {/* Recommended Next Step + Quick Document Actions */}
      <div
        className={`rounded-lg border p-3.5 flex flex-wrap items-center justify-between gap-3 ${accent.actionBox}`}
      >
        <div className="text-sm min-w-0 flex-1 leading-relaxed">
          <span className="font-bold text-slate-900 dark:text-white">
            {t.nextStepLabel}:{" "}
          </span>
          <span className="text-slate-800 dark:text-slate-200">
            {localized?.action || finding.expected}
          </span>
        </div>

        {finding.status !== "PASS" && (
          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            {primaryEvidence ? (
              <>
                <button
                  type="button"
                  onClick={() => onInspectEvidence(primaryEvidence, finding.check_id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-tealbrand-600 dark:text-teal-400" />
                  <span>{t.inspectEvidenceBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onReplaceEvidenceDoc(primaryEvidence)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.replaceCitedBtn}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onAttachMissing}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{t.attachMissingBtn}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cited Document Evidence */}
      {finding.evidence.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.evidenceLabel}
          </p>
          <div className="flex flex-col gap-1.5">
            {finding.evidence.map((ev, i) => (
              <button
                key={`${ev.doc_id}-${i}`}
                type="button"
                onClick={() => onInspectEvidence(ev, finding.check_id)}
                className="text-left group rounded-lg border border-slate-200 dark:border-slate-800 hover:border-tealbrand-600 dark:hover:border-teal-400 bg-slate-50/70 dark:bg-[#101929] px-3.5 py-2.5 text-xs sm:text-sm transition-colors flex items-center justify-between gap-3"
              >
                <span className="min-w-0">
                  <span className="font-semibold text-navy-900 dark:text-teal-300">
                    {ev.filename || ev.doc_id} (Page {ev.page})
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 ml-2">
                    “{ev.quote}”
                  </span>
                </span>
                <span className="no-print shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-tealbrand-700 dark:text-teal-400 opacity-85 group-hover:opacity-100">
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.previewBtn}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
