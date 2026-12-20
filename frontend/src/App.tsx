import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Compass,
  Eye,
  FileCheck2,
  FileText,
  Globe,
  Loader2,
  LogOut,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Upload,
  Volume2,
  XCircle,
} from "lucide-react";
import { AuthScreen } from "./components/AuthScreen";
import { CheckAssistantDrawer } from "./components/CheckAssistantDrawer";
import { DocumentInspector } from "./components/DocumentInspector";
import { FindingCard } from "./components/FindingCard";
import { HistoryView } from "./components/HistoryView";
import { HomeView } from "./components/HomeView";
import { SettingsPopover } from "./components/SettingsPopover";
import { MAHADBT_SCHEMES } from "./data/mahadbtSchemes";
import { UI_COPY } from "./i18n";
import {
  AppStep,
  CheckHistoryEntry,
  CheckStatus,
  EvidenceRef,
  FilterTab,
  Finding,
  InspectedTarget,
  LanguageCode,
  LocalizeResponse,
  LocalizedItem,
  MahaDBTScheme,
  PreflightResult,
  UISettings,
  UserProfile,
} from "./types";
import {
  buildActionChecklistText,
  speakText,
  stopSpeaking,
} from "./utils/citizenActions";
import { getCurrentAcademicCycle } from "./utils/academicYear";
import {
  clearAllUserHistory,
  deleteUserHistoryEntry,
  getActiveSessionUser,
  listUserHistoryEntries,
  loadUserDraftFiles,
  saveUserDraftFiles,
  saveUserHistoryEntry,
  signOutAccount,
  storedEntriesToFiles,
} from "./utils/userStore";

const DEFAULT_SCHEME_ID = "mahadbt_rcsmy_tech_2026_27";
const MAX_FILES = 10;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
const SETTINGS_STORAGE_KEY = "beforesubmit_ui_settings";

const DEFAULT_SETTINGS: UISettings = {
  theme: "light",
  fontScale: "normal",
  voiceRate: 1.0,
  showTechnicalMeta: false,
};

type SampleScenarioId =
  | "01_issues"
  | "02_corrected"
  | "03_hard_multiple_fixes"
  | "04_hard_boundary_pass"
  | "05_hard_injection_and_conflicts"
  | "06_hard_unreadable_scan";

function loadSavedSettings(): UISettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      theme:
        parsed.theme === "dark" || parsed.theme === "system" ? parsed.theme : "light",
      fontScale:
        parsed.fontScale === "comfortable" || parsed.fontScale === "large"
          ? parsed.fontScale
          : "normal",
      voiceRate:
        typeof parsed.voiceRate === "number" &&
        parsed.voiceRate >= 0.8 &&
        parsed.voiceRate <= 1.3
          ? parsed.voiceRate
          : 1.0,
      showTechnicalMeta: Boolean(parsed.showTechnicalMeta),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function computeFilesSignature(list: File[], schemeId: string): string {
  return `${schemeId}::` + list.map((f) => `${f.name}:${f.size}:${f.lastModified}`).join("|");
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusSortRank(status: CheckStatus): number {
  if (status === "FIX") return 0;
  if (status === "REVIEW") return 1;
  return 2;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(getActiveSessionUser);
  const [step, setStep] = useState<AppStep>("home");
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(DEFAULT_SCHEME_ID);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [settings, setSettings] = useState<UISettings>(loadSavedSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [files, setFiles] = useState<File[]>([]);
  const [hydratedUserEmail, setHydratedUserEmail] = useState<string | null>(null);
  const [submittedSignature, setSubmittedSignature] = useState<string>("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoadingSample, setIsLoadingSample] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analyzeStage, setAnalyzeStage] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);

  const [result, setResult] = useState<PreflightResult | null>(null);
  const [previousResult, setPreviousResult] = useState<PreflightResult | null>(null);
  const [historyEntries, setHistoryEntries] = useState<CheckHistoryEntry[]>([]);
  const [isLocalizing, setIsLocalizing] = useState(false);

  const [rightPanelMode, setRightPanelMode] = useState<"factors" | "preview">("factors");
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [inspectorExpanded, setInspectorExpanded] = useState<boolean>(false);
  const [inspectedTarget, setInspectedTarget] = useState<InspectedTarget | null>(null);

  const [copiedSlip, setCopiedSlip] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const settingsWrapRef = useRef<HTMLDivElement | null>(null);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);

  const t = UI_COPY[language];
  const cycle = useMemo(() => getCurrentAcademicCycle(), []);
  const activeScheme: MahaDBTScheme =
    MAHADBT_SCHEMES.find((s) => s.id === selectedSchemeId) || MAHADBT_SCHEMES[0];
  const activeSchemeCopy = activeScheme[language];
  const activeSchemeScope = activeSchemeCopy.scope.replace(/20\d{2}-\d{2}/, cycle.academicYear);
  const reportSchemeDisplayName = (() => {
    if (!result) return activeSchemeCopy.name;
    const matched = MAHADBT_SCHEMES.find((s) => s.id === result.scheme_id);
    return matched ? matched[language].name : result.scheme_name;
  })();

  // Sync theme + font scale to <html>
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }

    const applyTheme = () => {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const shouldBeDark =
        settings.theme === "dark" || (settings.theme === "system" && prefersDark);
      document.documentElement.classList.toggle("dark", shouldBeDark);
    };

    applyTheme();
    document.documentElement.dataset.scale = settings.fontScale;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [settings]);

  // Hydrate strictly isolated per-user draft documents & check history upon login, landing on Home!
  useEffect(() => {
    let cancelled = false;

    if (!currentUser) {
      setHydratedUserEmail(null);
      setFiles([]);
      setHistoryEntries([]);
      setResult(null);
      setPreviousResult(null);
      setSubmittedSignature("");
      setInspectedTarget(null);
      return;
    }

    setResult(null);
    setPreviousResult(null);
    setSubmittedSignature("");
    setInspectedTarget(null);
    setStep("home");

    Promise.all([
      listUserHistoryEntries(currentUser.email),
      loadUserDraftFiles(currentUser.email),
    ]).then(([userHist, userDrafts]) => {
      if (cancelled) return;
      setHistoryEntries(userHist);
      setFiles(userDrafts);
      if (userDrafts.length > 0) {
        setInspectedTarget({ fileIndex: 0 });
      } else {
        setRightPanelMode("factors");
      }
      setHydratedUserEmail(currentUser.email);
    });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  // Persist user's active draft documents strictly under their own email
  useEffect(() => {
    if (!currentUser || hydratedUserEmail !== currentUser.email) return;
    void saveUserDraftFiles(currentUser.email, files);
  }, [files, currentUser, hydratedUserEmail]);

  // Close settings popover on outside click or Escape
  useEffect(() => {
    if (!settingsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (settingsWrapRef.current && !settingsWrapRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [settingsOpen]);

  // Local uncompressed object URLs for PDF/Image preview
  const [blobUrls, setBlobUrls] = useState<string[]>([]);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantFocusCheckId, setAssistantFocusCheckId] = useState<string | null>(null);

  useEffect(() => {
    if (step !== "report") {
      setAssistantOpen(false);
    }
  }, [step]);
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setBlobUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    if (!isSubmitting) return;
    const started = performance.now();
    setElapsedSeconds(0);
    const id = window.setInterval(() => {
      setElapsedSeconds((performance.now() - started) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [isSubmitting]);

  const currentFilesSignature = useMemo(
    () => computeFilesSignature(files, selectedSchemeId),
    [files, selectedSchemeId]
  );
  const hasPendingFileChanges =
    Boolean(result) && currentFilesSignature !== submittedSignature && files.length > 0;

  const isDarkActive =
    settings.theme === "dark" ||
    (settings.theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const toggleQuickTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: isDarkActive ? "light" : "dark",
    }));
  };

  const handleSignOut = () => {
    stopSpeaking();
    setIsSpeaking(false);
    setAssistantOpen(false);
    setAssistantFocusCheckId(null);
    signOutAccount();
    setCurrentUser(null);
  };

  const handleLanguageChange = async (newLang: LanguageCode) => {
    stopSpeaking();
    setIsSpeaking(false);
    setLanguage(newLang);
    if (!result || result.language === newLang) return;

    setIsLocalizing(true);
    try {
      const resp = await fetch("/api/localize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checks: result.checks,
          language: newLang,
        }),
      });
      if (resp.ok) {
        const data: LocalizeResponse = await resp.json();
        setResult((prev) =>
          prev
            ? {
                ...prev,
                language: data.language,
                localized: data.localized,
                disclaimer: data.disclaimer,
              }
            : prev
        );
      }
    } catch {
      // keep responsive
    } finally {
      setIsLocalizing(false);
    }
  };

  // Gate application behind Sign In / Sign Up page first
  if (!currentUser) {
    return (
      <AuthScreen
        language={language}
        onLanguageChange={handleLanguageChange}
        isDarkActive={isDarkActive}
        onToggleTheme={toggleQuickTheme}
        onAuthenticated={(user) => setCurrentUser(user)}
        t={t}
      />
    );
  }

  const handleSelectSchemeAndStart = (scheme: MahaDBTScheme) => {
    setSelectedSchemeId(scheme.id);
    setStep("workspace");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateAndSetFiles = (candidateFiles: File[], focusIndex?: number) => {
    setUploadError(null);
    const allowedExt = /\.(pdf|png|jpe?g)$/i;
    const filtered: File[] = [];

    for (const f of candidateFiles) {
      if (!allowedExt.test(f.name)) {
        setUploadError(
          `Unsupported file type: ${f.name}. Only PDF, PNG, and JPG/JPEG are allowed.`
        );
        return false;
      }
      if (f.size === 0) {
        setUploadError(`Empty file detected: ${f.name}.`);
        return false;
      }
      if (f.size > MAX_FILE_BYTES) {
        setUploadError(`${f.name} exceeds the 5 MB per-file limit.`);
        return false;
      }
      filtered.push(f);
    }

    if (filtered.length > MAX_FILES) {
      setUploadError(`Maximum ${MAX_FILES} files allowed per check.`);
      return false;
    }

    const totalSize = filtered.reduce((acc, f) => acc + f.size, 0);
    if (totalSize > MAX_TOTAL_BYTES) {
      setUploadError("Total file size exceeds the 20 MB limit.");
      return false;
    }

    setFiles(filtered);
    if (typeof focusIndex === "number" && focusIndex >= 0 && focusIndex < filtered.length) {
      setInspectedTarget({ fileIndex: focusIndex });
    } else if (
      filtered.length > 0 &&
      (!inspectedTarget || inspectedTarget.fileIndex >= filtered.length)
    ) {
      setInspectedTarget({ fileIndex: 0 });
    }
    return true;
  };

  const handleAddFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const merged = [...files];
    let lastTouchedIdx = merged.length;
    for (const f of Array.from(incoming)) {
      const existingIdx = merged.findIndex((m) => m.name === f.name);
      if (existingIdx >= 0) {
        merged[existingIdx] = f;
        lastTouchedIdx = existingIdx;
      } else {
        merged.push(f);
        lastTouchedIdx = merged.length - 1;
      }
    }
    validateAndSetFiles(merged, lastTouchedIdx);
  };

  const handleRemoveFile = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    setUploadError(null);
    setFiles(next);
    if (next.length === 0) {
      setInspectedTarget(null);
      setRightPanelMode("factors");
    } else if (inspectedTarget && inspectedTarget.fileIndex >= next.length) {
      setInspectedTarget({ fileIndex: next.length - 1 });
    }
  };

  const handleTriggerReplace = (index: number) => {
    setReplaceIndex(index);
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0 || replaceIndex === null) return;
    const replacement = incoming[0];
    const next = [...files];
    next[replaceIndex] = replacement;
    const idx = replaceIndex;
    setReplaceIndex(null);
    validateAndSetFiles(next, idx);
  };

  const resolveEvidenceFileIndex = (ev: EvidenceRef): number => {
    if (ev.filename) {
      const byExactName = files.findIndex((f) => f.name === ev.filename);
      if (byExactName >= 0) return byExactName;
    }
    const matchDocNum = /^doc_(\d+)$/.exec(ev.doc_id);
    if (matchDocNum) {
      const zeroBased = Number(matchDocNum[1]) - 1;
      if (zeroBased >= 0 && zeroBased < files.length) return zeroBased;
    }
    return files.length > 0 ? 0 : -1;
  };

  const handleInspectEvidence = (ev: EvidenceRef, checkId: string) => {
    const fileIndex = resolveEvidenceFileIndex(ev);
    if (fileIndex < 0) return;
    setInspectedTarget({
      fileIndex,
      docId: ev.doc_id,
      page: ev.page || 1,
      highlightQuote: ev.quote,
      checkId,
    });
    setInspectorOpen(true);
  };

  const handleReplaceEvidenceDoc = (ev: EvidenceRef) => {
    const fileIndex = resolveEvidenceFileIndex(ev);
    if (fileIndex >= 0) {
      handleTriggerReplace(fileIndex);
    } else {
      fileInputRef.current?.click();
    }
  };

  const loadSampleScenario = async (scenario: SampleScenarioId) => {
    setIsLoadingSample(true);
    setUploadError(null);
    try {
      const manifestResp = await fetch(`/api/samples/${scenario}`);
      if (!manifestResp.ok) {
        throw new Error("Could not load sample packet.");
      }
      const manifest: { scenario: string; files: string[] } = await manifestResp.json();
      const loadedFiles = await Promise.all(
        manifest.files.map(async (fname) => {
          const fResp = await fetch(
            `/api/samples/${scenario}/${encodeURIComponent(fname)}`
          );
          if (!fResp.ok) throw new Error(`Failed to fetch ${fname}`);
          const blob = await fResp.blob();
          const lower = fname.toLowerCase();
          const mime = lower.endsWith(".pdf")
            ? "application/pdf"
            : lower.endsWith(".png")
            ? "image/png"
            : "image/jpeg";
          return new File([blob], fname, { type: mime });
        })
      );
      validateAndSetFiles(loadedFiles, 0);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to load sample files.");
    } finally {
      setIsLoadingSample(false);
    }
  };

  const runPreflightCheck = async () => {
    if (isSubmitting || files.length === 0) return;

    stopSpeaking();
    setIsSpeaking(false);

    if (result) {
      setPreviousResult(result);
      setResult(null);
    }

    const runSignature = computeFilesSignature(files, selectedSchemeId);
    const snapshotFiles = [...files];
    setIsSubmitting(true);
    setApiError(null);
    setStep("analyze");
    setAnalyzeStage(0);

    const stageTimer1 = window.setTimeout(() => setAnalyzeStage(1), 400);
    const stageTimer2 = window.setTimeout(() => setAnalyzeStage(2), 3200);
    const stageTimer3 = window.setTimeout(() => setAnalyzeStage(3), 6500);

    try {
      const formData = new FormData();
      formData.append("scheme_id", selectedSchemeId);
      formData.append("language", language);
      for (const f of snapshotFiles) {
        formData.append("files", f, f.name);
      }

      const resp = await fetch("/api/preflight", {
        method: "POST",
        body: formData,
      });

      if (!resp.ok) {
        let detail = `Server returned status ${resp.status}.`;
        try {
          const errJson = await resp.json();
          if (errJson?.detail) detail = String(errJson.detail);
        } catch {
          // ignore
        }
        throw new Error(detail);
      }

      const data: PreflightResult = await resp.json();
      setSubmittedSignature(runSignature);
      setResult(data);
      setFilterTab("ALL");

      const savedEntry = await saveUserHistoryEntry(
        currentUser.email,
        data,
        snapshotFiles
      );
      setHistoryEntries((prev) => [
        savedEntry,
        ...prev.filter((item) => item.id !== savedEntry.id),
      ]);

      const firstActionable = data.checks.find(
        (c) => c.status !== "PASS" && c.evidence.length > 0
      );
      if (firstActionable && firstActionable.evidence[0]) {
        const ev = firstActionable.evidence[0];
        const idx = snapshotFiles.findIndex((f) => f.name === ev.filename);
        setInspectedTarget({
          fileIndex: idx >= 0 ? idx : 0,
          docId: ev.doc_id,
          page: ev.page || 1,
          highlightQuote: ev.quote,
          checkId: firstActionable.check_id,
        });
      } else if (snapshotFiles.length > 0) {
        setInspectedTarget({ fileIndex: 0 });
      }

      setStep("report");
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Network or API error during verification."
      );
    } finally {
      window.clearTimeout(stageTimer1);
      window.clearTimeout(stageTimer2);
      window.clearTimeout(stageTimer3);
      setIsSubmitting(false);
    }
  };

  const handleOpenHistoryEntry = async (entry: CheckHistoryEntry) => {
    const restoredFiles = storedEntriesToFiles(entry.storedFiles);
    setPreviousResult(null);
    if (entry.result.scheme_id) {
      setSelectedSchemeId(entry.result.scheme_id);
    }
    setFiles(restoredFiles);
    setSubmittedSignature(
      computeFilesSignature(restoredFiles, entry.result.scheme_id || selectedSchemeId)
    );

    let activeResult = entry.result;
    if (activeResult.language !== language) {
      try {
        const resp = await fetch("/api/localize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checks: activeResult.checks, language }),
        });
        if (resp.ok) {
          const loc: LocalizeResponse = await resp.json();
          activeResult = {
            ...activeResult,
            language: loc.language,
            localized: loc.localized,
            disclaimer: loc.disclaimer,
          };
        }
      } catch {
        // use stored copy
      }
    }

    setResult(activeResult);
    setFilterTab("ALL");
    if (restoredFiles.length > 0) {
      setInspectedTarget({ fileIndex: 0 });
    }
    setStep("report");
  };

  const handleDeleteHistoryEntry = async (entryId: string) => {
    await deleteUserHistoryEntry(currentUser.email, entryId);
    setHistoryEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const handleClearHistory = async () => {
    await clearAllUserHistory(currentUser.email);
    setHistoryEntries([]);
  };

  const previousStatusMap = new Map<string, CheckStatus>();
  if (previousResult) {
    for (const c of previousResult.checks) {
      previousStatusMap.set(c.check_id, c.status);
    }
  }

  const sortedFindings = (() => {
    if (!result) return [];
    const locMap = new Map<string, LocalizedItem>();
    for (const item of result.localized) {
      locMap.set(item.check_id, item);
    }
    return [...result.checks]
      .sort((a, b) => statusSortRank(a.status) - statusSortRank(b.status))
      .map((finding, sortedIdx) => ({
        indexNumber: sortedIdx + 1,
        finding,
        localized: locMap.get(finding.check_id),
        prevStatus: previousStatusMap.get(finding.check_id),
      }));
  })();

  const filteredFindings =
    filterTab === "ALL"
      ? sortedFindings
      : sortedFindings.filter((item) => item.finding.status === filterTab);

  const handleCopyActionSlip = async () => {
    if (!result) return;
    const text = buildActionChecklistText(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlip(true);
      window.setTimeout(() => setCopiedSlip(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleSpeakSummary = () => {
    if (!result) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    const actionable = sortedFindings.filter((f) => f.finding.status !== "PASS");
    const intro =
      language === "mr"
        ? `एकूण ७ तपासण्यांपैकी ${result.counts.fix} ठिकाणी सुधारणा आवश्यक आहे, ${result.counts.review} तपासणीसाठी आहे, आणि ${result.counts.pass} योग्य आहेत.`
        : language === "hi"
        ? `कुल 7 बिंदुओं में से ${result.counts.fix} में सुधार आवश्यक है, ${result.counts.review} समीक्षा के लिए है, और ${result.counts.pass} सत्यापित हैं।`
        : `Out of 7 checks, ${result.counts.fix} require action, ${result.counts.review} needs review, and ${result.counts.pass} are verified.`;

    const details = actionable
      .map(
        ({ indexNumber, localized, finding }) =>
          `${indexNumber}. ${localized?.title || finding.check_id}. ${
            localized?.action || finding.expected
          }`
      )
      .join(" ");

    setIsSpeaking(true);
    const ok = speakText(
      `${intro} ${details}`,
      language,
      settings.voiceRate,
      () => setIsSpeaking(false)
    );
    if (!ok) setIsSpeaking(false);
  };

  const handleSpeakFinding = (finding: Finding, localized?: LocalizedItem) => {
    const speech = `${localized?.title || finding.check_id}. ${
      localized?.explanation || finding.observed
    } ${localized?.action || finding.expected}`;
    setIsSpeaking(true);
    const ok = speakText(speech, language, settings.voiceRate, () =>
      setIsSpeaking(false)
    );
    if (!ok) setIsSpeaking(false);
  };

  const totalPacketBytes = files.reduce((acc, f) => acc + f.size, 0);
  const firstName = currentUser.name.split(" ")[0] || currentUser.name;

  // Adapt factors dynamically to the selected scheme's income limit and auto-computed FY/AY!
  const dynamicVerificationFactors = t.verificationFactors.map((factor, idx) => {
    if (idx === 2) {
      return {
        ...factor,
        detail: factor.detail.replace(/20\d{2}-\d{2}/, cycle.previousFinancialYear),
      };
    }
    if (idx === 3) {
      return {
        ...factor,
        detail: `${t.incomeLimitLabel}: ${activeSchemeCopy.incomeLabel}`,
      };
    }
    return factor;
  });

  return (
    <div
      data-lang={language}
      className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] text-[#1E293B] dark:text-[#E2E8F0] transition-colors"
    >
      {/* Hidden Global File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
        className="hidden"
        onChange={(e) => {
          handleAddFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
        className="hidden"
        onChange={(e) => {
          handleReplaceFile(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Official Production 2-Tier Top Bar: Row 1 = Brand & Controls | Row 2 = Step Navigation (Zero Overlap) */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131D31]">
        {/* Row 1: Brand + Language + Theme + Settings + User Account */}
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => !isSubmitting && setStep("home")}
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-navy-900 dark:bg-tealbrand-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {t.appName}
            </span>
          </button>

          {/* Right Controls: Language + Theme + Settings + User Account */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={t.chooseLanguage}
              className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#0B1322] border border-slate-200 dark:border-slate-800"
            >
              <Globe
                className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-1.5 mr-1 hidden sm:block"
                aria-hidden="true"
              />
              {(
                [
                  { code: "en", label: "EN" },
                  { code: "mr", label: "मराठी" },
                  { code: "hi", label: "हिन्दी" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleLanguageChange(opt.code)}
                  disabled={isLocalizing}
                  className={`min-h-[28px] px-2.5 py-0.5 rounded-md text-xs font-semibold transition-colors ${
                    language === opt.code
                      ? "bg-white dark:bg-slate-800 text-navy-900 dark:text-teal-300 shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label={isDarkActive ? t.themeLight : t.themeDark}
              title={isDarkActive ? t.themeLight : t.themeDark}
              className="min-h-[34px] w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300"
            >
              {isDarkActive ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div ref={settingsWrapRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                aria-label={t.settingsBtn}
                className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  settingsOpen
                    ? "border-tealbrand-600 bg-teal-50 dark:bg-teal-950/60 text-navy-900 dark:text-teal-300"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.settingsBtn}</span>
              </button>

              {settingsOpen && (
                <SettingsPopover
                  settings={settings}
                  onChange={setSettings}
                  onReset={() => setSettings(DEFAULT_SETTINGS)}
                  onClose={() => setSettingsOpen(false)}
                  t={t}
                />
              )}
            </div>

            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <div
                title={currentUser.email}
                className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#172235] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span className="w-5 h-5 rounded-full bg-navy-900 dark:bg-tealbrand-600 text-white text-[11px] font-bold flex items-center justify-center uppercase">
                  {firstName.charAt(0)}
                </span>
                <span className="max-w-[110px] truncate">{firstName}</span>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                title={t.signOutBtn}
                aria-label={t.signOutBtn}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold text-slate-600 hover:text-red-700 dark:text-slate-300 dark:hover:text-red-300 inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.signOutBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Dedicated Full-Width Step Navigation Strip (Spacious, Clean, Never Overlaps) */}
        <div className="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0D1526]">
          <nav
            aria-label="Application steps"
            className="max-w-[1320px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto"
          >
            {/* Home / Schemes */}
            <button
              type="button"
              onClick={() => !isSubmitting && setStep("home")}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                step === "home"
                  ? "bg-navy-900 text-white dark:bg-tealbrand-500 dark:text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{t.navHome}</span>
            </button>

            <span className="text-slate-300 dark:text-slate-700 select-none shrink-0">/</span>

            {/* Step 1: Verify Documents */}
            <button
              type="button"
              onClick={() => !isSubmitting && setStep("workspace")}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 shrink-0 ${
                step === "workspace" || step === "analyze"
                  ? "bg-navy-900 text-white dark:bg-tealbrand-500 dark:text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                  step === "workspace" || step === "analyze"
                    ? "bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                1
              </span>
              <span>{t.navVerify}</span>
              {files.length > 0 && (
                <span className="text-[11px] px-1.5 rounded-full bg-teal-500/20 text-current font-bold tabular-nums">
                  {files.length}
                </span>
              )}
            </button>

            <span className="text-slate-300 dark:text-slate-700 select-none shrink-0">/</span>

            {/* Step 2: Current Report */}
            <button
              type="button"
              disabled={!result}
              onClick={() => result && setStep("report")}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 shrink-0 ${
                step === "report"
                  ? "bg-navy-900 text-white dark:bg-tealbrand-500 dark:text-slate-950 shadow-sm"
                  : result
                  ? "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  : "text-slate-400 dark:text-slate-600 cursor-not-allowed"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                  step === "report"
                    ? "bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950"
                    : result
                    ? "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    : "bg-slate-200/60 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600"
                }`}
              >
                2
              </span>
              <span>{t.navReport}</span>
            </button>

            <span className="text-slate-300 dark:text-slate-700 select-none shrink-0">/</span>

            {/* Step 3: History */}
            <button
              type="button"
              onClick={() => !isSubmitting && setStep("history")}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 shrink-0 ${
                step === "history"
                  ? "bg-navy-900 text-white dark:bg-tealbrand-500 dark:text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                  step === "history"
                    ? "bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                3
              </span>
              <span>{t.navHistory}</span>
              {historyEntries.length > 0 && (
                <span className="text-[11px] px-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold tabular-nums">
                  {historyEntries.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-7">
        {/* VIEW 0: ANIMATED HOME PAGE & MAHADBT MULTI-SCHEME DIRECTORY */}
        {step === "home" && (
          <HomeView
            userName={currentUser.name}
            language={language}
            selectedSchemeId={selectedSchemeId}
            onSelectSchemeAndStart={handleSelectSchemeAndStart}
            t={t}
          />
        )}

        {/* STEP 1: VERIFY DOCUMENTS FOR SELECTED SCHEME */}
        {step === "workspace" && (
          <div className="space-y-7 animate-rise">
            {/* Selected Scheme Header with Dynamic Inline Switcher + Browse All button */}
            <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/70 text-tealbrand-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-semibold">
                    {activeSchemeCopy.categoryBadge}
                  </span>
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    {activeSchemeCopy.department}
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {activeSchemeCopy.incomeLabel}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {activeSchemeCopy.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {activeSchemeScope}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={t.changeSchemeBtn}
                  value={selectedSchemeId}
                  onChange={(e) => setSelectedSchemeId(e.target.value)}
                  className="min-h-[38px] max-w-[260px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {MAHADBT_SCHEMES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s[language].name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setStep("home")}
                  className="whitespace-nowrap min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-tealbrand-600 dark:text-teal-400" />
                  <span>{t.changeSchemeBtn}</span>
                </button>
              </div>
            </div>

            {/* 12-Column Split: Left = Upload & Queue | Right = Numbered Factors OR Live Preview */}
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Left 7 Cols */}
              <div
                className={`${
                  rightPanelMode === "preview" && files.length > 0 && inspectorExpanded
                    ? "lg:col-span-5"
                    : "lg:col-span-7"
                } space-y-5`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      1. {t.uploadTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                      {t.uploadSubtitle}
                    </p>
                  </div>

                  {/* Sample Packet Selector */}
                  <select
                    aria-label={t.sampleMenuLabel}
                    disabled={isLoadingSample}
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        void loadSampleScenario(e.target.value as SampleScenarioId);
                      }
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    <option value="">{t.sampleMenuLabel}...</option>
                    <option value="01_issues">{t.loadSampleIssues}</option>
                    <option value="02_corrected">{t.loadSampleCorrected}</option>
                    <option value="03_hard_multiple_fixes">
                      Packet 03 — Multiple Discrepancies (7 files)
                    </option>
                    <option value="04_hard_boundary_pass">
                      Packet 04 — Exact Thresholds (7 files)
                    </option>
                    <option value="05_hard_injection_and_conflicts">
                      Packet 05 — Conflicting Income Records (7 files)
                    </option>
                    <option value="06_hard_unreadable_scan">
                      Packet 06 — Unclear Scan Quality (3 files)
                    </option>
                  </select>
                </div>

                {/* Dropzone */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleAddFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-tealbrand-600 dark:hover:border-teal-400 bg-white dark:bg-[#172235]/70 px-6 py-8 text-center transition-colors shadow-sm"
                >
                  <Upload className="w-6 h-6 text-tealbrand-600 dark:text-teal-400 mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">
                    {t.dropzoneHint}
                  </p>
                  <span className="inline-flex min-h-[38px] items-center px-4 py-1.5 rounded-lg bg-navy-900 dark:bg-tealbrand-600 text-white text-xs sm:text-sm font-semibold">
                    {t.browseFiles}
                  </span>
                </div>

                {uploadError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:text-red-200 flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Selected Documents List */}
                {files.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {t.selectedFiles} ({files.length}/{MAX_FILES}) ·{" "}
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatBytes(totalPacketBytes)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFiles([]);
                          setInspectedTarget(null);
                          setRightPanelMode("factors");
                        }}
                        className="font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        {t.clearAll}
                      </button>
                    </div>

                    <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172235] overflow-hidden">
                      {files.map((f, idx) => {
                        const isSelected =
                          rightPanelMode === "preview" && inspectedTarget?.fileIndex === idx;
                        return (
                          <li
                            key={`${f.name}-${idx}`}
                            className={`py-2.5 px-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm transition-colors ${
                              isSelected
                                ? "bg-teal-50/70 dark:bg-teal-950/30"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedTarget({ fileIndex: idx });
                                setRightPanelMode("preview");
                              }}
                              className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                            >
                              <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                                {idx + 1}
                              </span>
                              <FileText className="w-4 h-4 text-tealbrand-600 dark:text-teal-400 shrink-0" />
                              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {f.name}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                                {formatBytes(f.size)}
                              </span>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectedTarget({ fileIndex: idx });
                                  setRightPanelMode("preview");
                                }}
                                className="min-h-[30px] px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                <span>{t.previewBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTriggerReplace(idx)}
                                className="min-h-[30px] px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
                              >
                                {t.replaceFile}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveFile(idx)}
                                aria-label={`${t.removeFile} ${f.name}`}
                                className="min-h-[30px] px-2 py-0.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Primary Verify CTA */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={files.length === 0 || isSubmitting}
                    onClick={runPreflightCheck}
                    className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{previousResult || result ? t.runRecheck : t.runPreflight}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {result && (
                    <button
                      type="button"
                      onClick={() => setStep("report")}
                      className="text-xs sm:text-sm font-semibold text-tealbrand-700 dark:text-teal-400 hover:underline"
                    >
                      2. {t.navReport} →
                    </button>
                  )}
                </div>

                {/* User's Recent Checks */}
                {historyEntries.length > 0 && (
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.recentChecksLabel}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep("history")}
                        className="text-xs font-semibold text-tealbrand-700 dark:text-teal-400 hover:underline"
                      >
                        3. {t.navHistory} ({historyEntries.length})
                      </button>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172235] px-4">
                      {historyEntries.slice(0, 2).map((entry) => (
                        <div
                          key={entry.id}
                          className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {new Date(entry.createdAt).toLocaleString(undefined, {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="text-slate-400 mx-2">·</span>
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              {entry.result.scheme_name.slice(0, 38)}...
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {entry.result.counts.pass}/{entry.result.counts.total}{" "}
                              {t.summaryPass}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenHistoryEntry(entry)}
                              className="font-bold text-navy-900 dark:text-teal-300 hover:underline"
                            >
                              {t.openHistoryReportBtn} →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right 5 Cols: Numbered "Documents & Factors We Verify" OR Document Viewer */}
              <div
                className={`${
                  rightPanelMode === "preview" && files.length > 0 && inspectorExpanded
                    ? "lg:col-span-7"
                    : "lg:col-span-5"
                } lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-8 space-y-4`}
              >
                {files.length > 0 && (
                  <div className="flex items-center gap-5 border-b border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setRightPanelMode("factors")}
                      className={`pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                        rightPanelMode === "factors"
                          ? "border-tealbrand-600 dark:border-teal-400 text-slate-900 dark:text-white"
                          : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {t.tabWhatWeCheck}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightPanelMode("preview")}
                      className={`pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                        rightPanelMode === "preview"
                          ? "border-tealbrand-600 dark:border-teal-400 text-slate-900 dark:text-white"
                          : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {t.tabDocPreview} ({files.length})
                    </button>
                  </div>
                )}

                {rightPanelMode === "preview" && files.length > 0 ? (
                  <DocumentInspector
                    files={files}
                    blobUrls={blobUrls}
                    extractedDocs={result?.documents}
                    target={inspectedTarget}
                    onSelectFileIndex={(idx) => setInspectedTarget({ fileIndex: idx })}
                    onReplaceFile={handleTriggerReplace}
                    onClose={() => setRightPanelMode("factors")}
                    expanded={inspectorExpanded}
                    onToggleExpand={() => setInspectorExpanded((v) => !v)}
                    showTechnicalMeta={settings.showTechnicalMeta}
                    t={t}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <FileCheck2 className="w-4 h-4 text-tealbrand-600 dark:text-teal-400 shrink-0" />
                        <span>{t.trustPanelTitle}</span>
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {t.trustPanelSubtitle}
                      </p>
                    </div>

                    <ol className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                      {dynamicVerificationFactors.map((factor, idx) => (
                        <li
                          key={idx}
                          className="py-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-navy-900 dark:text-teal-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {factor.title}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                {factor.detail}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                            {factor.tag}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ANALYZE PROGRESS */}
        {step === "analyze" && (
          <section className="max-w-xl mx-auto py-8 space-y-6 animate-rise">
            {!apiError ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Loader2 className="w-5 h-5 text-tealbrand-600 dark:text-teal-400 animate-spin shrink-0" />
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {t.analyzingTitle}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    <span>
                      {t.filesCountLabel}: <strong>{files.length}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      {t.elapsedLabel}: <strong>{elapsedSeconds.toFixed(1)}s</strong>
                    </span>
                  </div>
                </div>

                <ol className="space-y-2.5">
                  {t.analyzingStages.map((label, idx) => {
                    const active = idx === analyzeStage;
                    const done = idx < analyzeStage;
                    return (
                      <li
                        key={idx}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm ${
                          active
                            ? "border-tealbrand-600 dark:border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 font-semibold text-slate-900 dark:text-white"
                            : done
                            ? "border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172235] text-slate-500"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : active ? (
                          <Loader2 className="w-4 h-4 text-tealbrand-600 dark:text-teal-400 animate-spin shrink-0" />
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {idx + 1}
                          </span>
                        )}
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ol>
              </>
            ) : (
              <div
                role="alert"
                className="rounded-xl border border-red-200 dark:border-red-900/70 bg-white dark:bg-[#172235] p-6 space-y-4"
              >
                <div className="flex items-start gap-3 text-red-800 dark:text-red-300">
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-bold">{t.errorTitle}</h2>
                    <p className="text-sm mt-1 text-slate-700 dark:text-slate-300">
                      {apiError}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={runPreflightCheck}
                    className="min-h-[38px] px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 text-white text-xs font-semibold"
                  >
                    {t.retryBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setApiError(null);
                      setStep("workspace");
                    }}
                    className="min-h-[38px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t.backToUpload}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* STEP 2: NUMBERED VERIFICATION REPORT + SIDE-BY-SIDE VIEWER */}
        {step === "report" && result && (
          <div className="space-y-5 animate-rise">
            <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
              <h1 className="text-xl font-bold">
                {t.appName} — {t.reportTitle} ({currentUser.name})
              </h1>
              <p className="text-xs">{result.scheme_name}</p>
              <p className="text-xs mt-1">{result.disclaimer}</p>
            </div>

            {hasPendingFileChanges && (
              <div className="no-print rounded-xl border-2 border-tealbrand-600 dark:border-teal-500 bg-teal-50 dark:bg-[#0D2329] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-teal-100">
                  <RefreshCw className="w-4 h-4 text-tealbrand-700 dark:text-teal-300 shrink-0" />
                  <span>
                    {t.pendingChangesBanner} ({files.length}{" "}
                    {t.filesCountLabel.toLowerCase()})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={runPreflightCheck}
                  className="min-h-[36px] px-4 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-500 dark:hover:bg-teal-400 dark:text-slate-950 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>{t.runRecheck}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {previousResult && !hasPendingFileChanges && (
              <div className="no-print rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-teal-950 dark:text-teal-200 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>{t.recheckBanner}</span>
              </div>
            )}

            {/* Report Header & Filter Toolbar */}
            <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    2. {t.reportTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                    {reportSchemeDisplayName}
                  </p>
                </div>

                {/* Action Toolbar */}
                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAssistantFocusCheckId(null);
                      setAssistantOpen(true);
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-tealbrand-600 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/70 hover:bg-teal-100 dark:hover:bg-teal-900/80 text-tealbrand-800 dark:text-teal-200 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-tealbrand-600 dark:text-teal-400 shrink-0" />
                    <span>{t.askAssistantBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSpeakSummary}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                      isSpeaking
                        ? "border-tealbrand-600 bg-teal-50 dark:bg-teal-950 text-tealbrand-700 dark:text-teal-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {isSpeaking ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isSpeaking ? t.stopListeningBtn : t.listenSummaryBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyActionSlip}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    {copiedSlip ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <ClipboardCopy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedSlip ? t.copiedChecklistMsg : t.copyChecklistBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t.printSlipBtn}</span>
                  </button>

                  {files.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setInspectorOpen((v) => !v)}
                      className="hidden lg:inline-flex min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 items-center gap-1.5"
                    >
                      {inspectorOpen ? (
                        <PanelRightClose className="w-3.5 h-3.5" />
                      ) : (
                        <PanelRightOpen className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {inspectorOpen ? t.closeInspectorBtn : t.openInspectorBtn}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setStep("workspace")}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.correctAndRecheckBtn}</span>
                  </button>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="no-print flex flex-wrap items-center gap-2 tabular-nums">
                <button
                  type="button"
                  onClick={() => setFilterTab("ALL")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    filterTab === "ALL"
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white"
                      : "bg-white dark:bg-[#172235] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {t.filterAll} ({result.counts.total})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("FIX")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    filterTab === "FIX"
                      ? "bg-red-600 text-white border-red-600"
                      : "bg-red-50/70 dark:bg-red-950/40 border-red-200 dark:border-red-900/70 text-red-800 dark:text-red-300"
                  }`}
                >
                  {t.summaryFix} ({result.counts.fix})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("REVIEW")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    filterTab === "REVIEW"
                      ? "bg-amber-500 text-slate-950 border-amber-500"
                      : "bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/70 text-amber-900 dark:text-amber-300"
                  }`}
                >
                  {t.summaryReview} ({result.counts.review})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("PASS")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    filterTab === "PASS"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/70 text-emerald-900 dark:text-emerald-300"
                  }`}
                >
                  {t.summaryPass} ({result.counts.pass})
                </button>
              </div>
            </div>

            {/* Split Workspace: Numbered Findings + Document Viewer */}
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div
                className={`${
                  inspectorOpen && files.length > 0
                    ? inspectorExpanded
                      ? "lg:col-span-5"
                      : "lg:col-span-7"
                    : "lg:col-span-12"
                } space-y-4`}
              >
                {filteredFindings.map(({ indexNumber, finding, localized, prevStatus }) => (
                  <FindingCard
                    key={finding.check_id}
                    indexNumber={indexNumber}
                    finding={finding}
                    localized={localized}
                    prevStatus={prevStatus}
                    showTechnicalMeta={settings.showTechnicalMeta}
                    onInspectEvidence={handleInspectEvidence}
                    onAttachMissing={() => fileInputRef.current?.click()}
                    onReplaceEvidenceDoc={handleReplaceEvidenceDoc}
                    onSpeakFinding={handleSpeakFinding}
                    onAskAssistant={(cid) => {
                      setAssistantFocusCheckId(cid);
                      setAssistantOpen(true);
                    }}
                    t={t}
                  />
                ))}

                <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                  {result.disclaimer}
                </p>

                <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setIsSpeaking(false);
                      setAssistantOpen(false);
                      setAssistantFocusCheckId(null);
                      setPreviousResult(null);
                      setResult(null);
                      setFiles([]);
                      setSubmittedSignature("");
                      setInspectedTarget(null);
                      setStep("home");
                    }}
                    className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t.startNewRunBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep("workspace")}
                    className="min-h-[38px] px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.correctAndRecheckBtn}</span>
                  </button>
                </div>
              </div>

              {inspectorOpen && files.length > 0 && (
                <div
                  className={`${
                    inspectorExpanded ? "lg:col-span-7" : "lg:col-span-5"
                  } lg:sticky lg:top-20`}
                >
                  <DocumentInspector
                    files={files}
                    blobUrls={blobUrls}
                    extractedDocs={result.documents}
                    target={inspectedTarget}
                    onSelectFileIndex={(idx) => setInspectedTarget({ fileIndex: idx })}
                    onReplaceFile={handleTriggerReplace}
                    onClose={() => setInspectorOpen(false)}
                    expanded={inspectorExpanded}
                    onToggleExpand={() => setInspectorExpanded((v) => !v)}
                    showTechnicalMeta={settings.showTechnicalMeta}
                    t={t}
                  />
                </div>
              )}
            </div>

            <CheckAssistantDrawer
              open={assistantOpen}
              onClose={() => setAssistantOpen(false)}
              result={result}
              focusCheckId={assistantFocusCheckId}
              onChangeFocusCheckId={setAssistantFocusCheckId}
              language={language}
              voiceRate={settings.voiceRate}
              t={t}
            />
          </div>
        )}

        {/* STEP 3: PER-USER ISOLATED VERIFICATION HISTORY */}
        {step === "history" && (
          <div className="animate-rise">
            <HistoryView
              entries={historyEntries}
              onOpenEntry={handleOpenHistoryEntry}
              onDeleteEntry={handleDeleteHistoryEntry}
              onClearAll={handleClearHistory}
              onStartNewCheck={() => setStep("home")}
              t={t}
            />
          </div>
        )}
      </main>

      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131D31] mt-10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>{t.footerNote}</span>
          <span>{currentUser.email}</span>
        </div>
      </footer>
    </div>
  );
}
