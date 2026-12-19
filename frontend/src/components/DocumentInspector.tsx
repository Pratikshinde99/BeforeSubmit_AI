import { useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Quote,
  RefreshCw,
  X,
} from "lucide-react";
import { UIStrings } from "../i18n";
import { ExtractedDocument, InspectedTarget } from "../types";

interface DocumentInspectorProps {
  files: File[];
  blobUrls: string[];
  extractedDocs?: ExtractedDocument[];
  target: InspectedTarget | null;
  onSelectFileIndex: (index: number) => void;
  onReplaceFile: (index: number) => void;
  onClose?: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
  showTechnicalMeta: boolean;
  t: UIStrings;
}

type ImageZoom = "fit" | "100" | "150";

export function DocumentInspector({
  files,
  blobUrls,
  extractedDocs,
  target,
  onSelectFileIndex,
  onReplaceFile,
  onClose,
  expanded,
  onToggleExpand,
  showTechnicalMeta,
  t,
}: DocumentInspectorProps) {
  const [imageZoom, setImageZoom] = useState<ImageZoom>("fit");

  const activeIdx =
    target && target.fileIndex >= 0 && target.fileIndex < files.length
      ? target.fileIndex
      : files.length > 0
      ? 0
      : -1;

  const activeFile = activeIdx >= 0 ? files[activeIdx] : null;
  const activeUrl = activeIdx >= 0 ? blobUrls[activeIdx] : "";
  const isPdf = activeFile
    ? activeFile.type === "application/pdf" || activeFile.name.toLowerCase().endsWith(".pdf")
    : false;

  const matchedExtracted: ExtractedDocument | undefined = extractedDocs
    ? extractedDocs.find(
        (d, i) =>
          (target?.docId && d.doc_id === target.docId) ||
          i === activeIdx ||
          d.filename === activeFile?.name
      )
    : undefined;

  const pdfSrc =
    isPdf && activeUrl
      ? `${activeUrl}#page=${target?.page || 1}&view=FitH&toolbar=1`
      : activeUrl;

  return (
    <aside
      aria-label={t.inspectorTitle}
      className="no-print flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] overflow-hidden shadow-sm h-full min-h-[540px]"
    >
      {/* Crisp Inspector Top Bar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101929] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isPdf ? (
            <FileText className="w-4 h-4 text-tealbrand-600 dark:text-teal-400 shrink-0" />
          ) : (
            <ImageIcon className="w-4 h-4 text-tealbrand-600 dark:text-teal-400 shrink-0" />
          )}
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
            {t.inspectorTitle}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isPdf && activeFile && (
            <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px] font-mono">
              {(
                [
                  { id: "fit", label: t.zoomFit },
                  { id: "100", label: t.zoom100 },
                  { id: "150", label: t.zoom150 },
                ] as const
              ).map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setImageZoom(z.id)}
                  className={`px-1.5 py-0.5 rounded transition-colors ${
                    imageZoom === z.id
                      ? "bg-navy-900 text-white dark:bg-tealbrand-600"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? t.normalWidth : t.expandWidth}
            className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{expanded ? t.normalWidth : t.expandWidth}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeInspectorBtn}
              className="p-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* File Switcher Tabs + Quick Replace */}
      {files.length > 0 && (
        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-[#111927]">
          <select
            aria-label={t.selectedFiles}
            value={activeIdx}
            onChange={(e) => onSelectFileIndex(Number(e.target.value))}
            className="flex-1 min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B111E] px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100"
          >
            {files.map((f, i) => (
              <option key={`${f.name}-${i}`} value={i}>
                {i + 1}. {f.name}
              </option>
            ))}
          </select>

          {activeIdx >= 0 && (
            <button
              type="button"
              onClick={() => onReplaceFile(activeIdx)}
              className="min-h-[32px] px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{t.replaceFile}</span>
            </button>
          )}
        </div>
      )}

      {/* Highlighted Verbatim Quote Callout */}
      {target?.highlightQuote && (
        <div className="px-4 py-3 border-b border-teal-200 dark:border-teal-900/70 bg-teal-50/80 dark:bg-teal-950/40 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-teal-800 dark:text-teal-300">
            <span className="inline-flex items-center gap-1.5">
              <Quote className="w-3.5 h-3.5" />
              {t.citedQuoteLabel}
            </span>
            <span>
              {showTechnicalMeta && target.checkId ? `${target.checkId} · ` : ""}Page{" "}
              {target.page || 1}
            </span>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            “{target.highlightQuote}”
          </p>
        </div>
      )}

      {/* Uncompressed Crisp Document Viewport */}
      <div className="flex-1 bg-slate-100 dark:bg-[#080D17] overflow-auto relative min-h-[360px]">
        {!activeFile ? (
          <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.inspectorEmpty}
          </div>
        ) : isPdf ? (
          <iframe
            key={pdfSrc}
            src={pdfSrc}
            title={activeFile.name}
            className="w-full h-full min-h-[440px] border-0 bg-white"
          />
        ) : (
          <div className="p-3 flex items-start justify-center min-h-full">
            <img
              src={activeUrl}
              alt={activeFile.name}
              style={
                imageZoom === "100"
                  ? { width: "auto", maxWidth: "none" }
                  : imageZoom === "150"
                  ? { width: "150%", maxWidth: "none" }
                  : { width: "100%", height: "auto" }
              }
              className="rounded border border-slate-300 dark:border-slate-700 bg-white shadow-sm"
            />
          </div>
        )}
      </div>

      {/* Optional Gemini Extracted Fields Table */}
      {showTechnicalMeta && matchedExtracted && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1422] p-3 max-h-52 overflow-auto space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {t.extractedFieldsLabel}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-teal-300">
              {matchedExtracted.doc_type} ({matchedExtracted.extraction_status})
            </span>
          </div>
          {matchedExtracted.fields.length > 0 ? (
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-mono">
                  <th className="py-1 pr-2">Field</th>
                  <th className="py-1 pr-2">Value</th>
                  <th className="py-1">Pg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {matchedExtracted.fields.map((f, idx) => (
                  <tr key={`${f.key}-${idx}`} className="text-slate-800 dark:text-slate-200">
                    <td className="py-1 pr-2 font-mono text-slate-600 dark:text-slate-400">
                      {f.key}
                    </td>
                    <td className="py-1 pr-2 font-medium">{String(f.value ?? "null")}</td>
                    <td className="py-1 font-mono text-slate-500">{f.page}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              No structured fields extracted from this upload.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
