import { ArrowRight, Clock, FileText, Trash2 } from "lucide-react";
import { UIStrings } from "../i18n";
import { CheckHistoryEntry } from "../types";

interface HistoryViewProps {
  entries: CheckHistoryEntry[];
  onOpenEntry: (entry: CheckHistoryEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onClearAll: () => void;
  onStartNewCheck: () => void;
  t: UIStrings;
}

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function HistoryView({
  entries,
  onOpenEntry,
  onDeleteEntry,
  onClearAll,
  onStartNewCheck,
  t,
}: HistoryViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.historyTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {t.historySubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="min-h-[36px] px-3 py-1.5 rounded-md border border-red-200 dark:border-red-900/70 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold text-red-700 dark:text-red-300 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.clearHistoryBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartNewCheck}
            className="min-h-[36px] px-4 py-1.5 rounded-md bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <span>{t.startNewRunBtn}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="py-16 text-center space-y-3 border border-dashed border-slate-300 dark:border-slate-800 rounded-lg">
          <Clock className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {t.historyEmptyTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.historyEmptyDesc}
          </p>
        </div>
      ) : (
        <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-[#111927] divide-y divide-slate-200 dark:divide-slate-800">
          {entries.map((entry) => {
            const { counts } = entry.result;
            return (
              <div
                key={entry.id}
                className="px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-tealbrand-600 dark:text-teal-400" />
                      {formatTimestamp(entry.createdAt)}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {entry.fileNames.length} {t.filesCountLabel.toLowerCase()}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {entry.result.scheme_name}
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {entry.fileNames.join(", ")}
                  </p>
                </div>

                {/* Status Summary Pills + Open/Delete */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                    {counts.fix > 0 && (
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/70 dark:text-red-200 dark:border-red-800">
                        {counts.fix} {t.summaryFix}
                      </span>
                    )}
                    {counts.review > 0 && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800">
                        {counts.review} {t.summaryReview}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800">
                      {counts.pass}/{counts.total} {t.summaryPass}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenEntry(entry)}
                    className="min-h-[34px] px-3 py-1 rounded-md bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <span>{t.openHistoryReportBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={t.deleteHistoryBtn}
                    className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-500 hover:text-red-700 dark:text-slate-400 dark:hover:text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
