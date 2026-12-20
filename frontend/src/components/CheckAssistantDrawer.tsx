import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { UIStrings } from "../i18n";
import {
  AskCheckResponse,
  AssistantTurn,
  Finding,
  LanguageCode,
  LocalizedItem,
  PreflightResult,
} from "../types";
import { getCurrentAcademicCycle } from "../utils/academicYear";
import {
  isSpeechRecognitionSupported,
  speakText,
  SpeechRecognizerHandle,
  startVoiceCapture,
  stopSpeaking,
} from "../utils/citizenActions";

interface CheckAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  result: PreflightResult;
  focusCheckId: string | null;
  onChangeFocusCheckId: (checkId: string | null) => void;
  language: LanguageCode;
  voiceRate: number;
  t: UIStrings;
}

function renderFormattedInline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-xs font-mono text-navy-900 dark:text-teal-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderFormattedAnswer(text: string): ReactNode {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let currentBullets: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (currentBullets.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="list-disc pl-5 space-y-1.5 my-1.5">
        {currentBullets.map((b, i) => (
          <li key={i} className="leading-relaxed">
            {renderFormattedInline(b)}
          </li>
        ))}
      </ul>
    );
    currentBullets = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(`ul-${idx}`);
      return;
    }
    const bulletMatch = /^[-*•]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      currentBullets.push(bulletMatch[1]);
    } else {
      flushBullets(`ul-${idx}`);
      blocks.push(
        <p key={`p-${idx}`} className="leading-relaxed">
          {renderFormattedInline(line)}
        </p>
      );
    }
  });

  flushBullets("ul-end");
  return <div className="space-y-2">{blocks}</div>;
}

function getStarterSuggestions(
  language: LanguageCode,
  focusCheckId: string | null,
  fyLabel: string
): string[] {
  if (language === "mr") {
    if (focusCheckId === "INCOME_PERIOD") {
      return [
        `तहसीलदारांकडून ${fyLabel} चा उत्पन्नाचा दाखला कसा काढावा?`,
        "आपले सरकार / सेतू केंद्रात उत्पन्नाच्या दाखल्यासाठी कोणती कागदपत्रे लागतात?",
      ];
    }
    if (focusCheckId === "CAP_REQUIRED") {
      return [
        "माझे CAP प्रवेश वाटप पत्र (Allotment Letter) कोठून डाउनलोड करावे?",
        "केवळ अर्जाच्या मसुद्यात CAP लिहिलेले पुरेसे का नाही?",
      ];
    }
    if (focusCheckId === "NAME_VARIATION") {
      return [
        "नावातील मधल्या आद्याक्षरामुळे (Initial) माझा अर्ज बाद होईल का?",
        "यासाठी नोटराईज्ड प्रतिज्ञापत्र (Affidavit) जोडणे आवश्यक आहे का?",
      ];
    }
    return [
      "मी सर्वात आधी कोणते कागदपत्र दुरुस्त करावे?",
      `नवीन ${fyLabel} उत्पन्नाचा दाखला कोठून मिळवावा?`,
      "नावातील किरकोळ फरकासाठी काय करावे?",
    ];
  }

  if (language === "hi") {
    if (focusCheckId === "INCOME_PERIOD") {
      return [
        `तहसीलदार से ${fyLabel} का नया आय प्रमाणपत्र कैसे बनवाएँ?`,
        "आपले सरकार / सेतु केंद्र में आय प्रमाणपत्र के लिए कौन-से दस्तावेज़ लगते हैं?",
      ];
    }
    if (focusCheckId === "CAP_REQUIRED") {
      return [
        "मैं अपना CAP आवंटन पत्र (Allotment Letter) कहाँ से डाउनलोड करूँ?",
        "केवल ड्राफ्ट में CAP लिखना पर्याप्त क्यों नहीं है?",
      ];
    }
    if (focusCheckId === "NAME_VARIATION") {
      return [
        "क्या मध्य नाम के संक्षिप्त रूप (Initial) से मेरा आवेदन अस्वीकार हो जाएगा?",
        "क्या इसके लिए एक ही व्यक्ति होने का शपथ-पत्र (Affidavit) लगेगा?",
      ];
    }
    return [
      "मुझे सबसे पहले कौन-सा दस्तावेज़ ठीक करना चाहिए?",
      `नया ${fyLabel} आय प्रमाणपत्र कहाँ से प्राप्त करें?`,
      "नाम की भिन्नता (Review) के लिए क्या कदम उठाएँ?",
    ];
  }

  if (focusCheckId === "INCOME_PERIOD") {
    return [
      `Where and how do I apply for an ${fyLabel} Income Certificate?`,
      "What supporting proofs are needed at Aaple Sarkar / Setu Kendra?",
    ];
  }
  if (focusCheckId === "CAP_REQUIRED") {
    return [
      "Where do I download my official CAP Allotment Letter?",
      "Why isn't mentioning CAP in my application draft sufficient?",
    ];
  }
  if (focusCheckId === "NAME_VARIATION") {
    return [
      "Will a middle-name initial get my scholarship rejected?",
      "Do I need a 'One and the Same Person' affidavit for college scrutiny?",
    ];
  }
  return [
    "Which flagged document should I fix first?",
    `How do I obtain a valid ${fyLabel} Income Certificate?`,
    "Will an abbreviated middle name cause rejection?",
  ];
}

export function CheckAssistantDrawer({
  open,
  onClose,
  result,
  focusCheckId,
  onChangeFocusCheckId,
  language,
  voiceRate,
  t,
}: CheckAssistantDrawerProps) {
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [followups, setFollowups] = useState<string[]>([]);

  const [voiceLang, setVoiceLang] = useState<LanguageCode>(language);
  const [isListening, setIsListening] = useState(false);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const [speakingTurnIdx, setSpeakingTurnIdx] = useState<number | null>(null);

  const recognizerRef = useRef<SpeechRecognizerHandle | null>(null);
  const latestTranscriptRef = useRef<string>("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const cycle = useMemo(() => getCurrentAcademicCycle(), []);
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    setVoiceLang(language);
  }, [language]);

  // Reset conversation if a completely new PreflightResult run_id arrives
  useEffect(() => {
    setTurns([]);
    setFollowups([]);
    setErrorMsg(null);
  }, [result.run_id]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, isLoading]);

  useEffect(() => {
    if (!open) {
      recognizerRef.current?.stop();
      setIsListening(false);
      stopSpeaking();
      setSpeakingTurnIdx(null);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
    };
  }, []);

  const locMap = useMemo(() => {
    const m = new Map<string, LocalizedItem>();
    for (const item of result.localized) {
      m.set(item.check_id, item);
    }
    return m;
  }, [result.localized]);

  const starterQuestions = useMemo(
    () =>
      followups.length > 0
        ? followups
        : getStarterSuggestions(language, focusCheckId, cycle.fyLabel),
    [followups, language, focusCheckId, cycle.fyLabel]
  );

  const submitQuestion = async (rawQuestion: string, spokenViaMic: boolean = false) => {
    const question = rawQuestion.trim();
    if (!question || isLoading) return;

    setErrorMsg(null);
    setInput("");
    latestTranscriptRef.current = "";
    stopSpeaking();
    setSpeakingTurnIdx(null);

    const priorHistory = turns.slice(-6).map((turn) => ({
      role: turn.role,
      content: turn.content,
    }));

    const nextTurns: AssistantTurn[] = [...turns, { role: "user", content: question }];
    setTurns(nextTurns);
    setIsLoading(true);

    try {
      const effectiveLang = spokenViaMic ? voiceLang : language;
      const resp = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme_id: result.scheme_id,
          language: effectiveLang,
          question,
          focus_check_id: focusCheckId,
          checks: result.checks,
          history: priorHistory,
        }),
      });

      if (!resp.ok) {
        let detail = `Assistant error (${resp.status}).`;
        try {
          const body = await resp.json();
          if (body?.detail) detail = String(body.detail);
        } catch {
          // ignore
        }
        throw new Error(detail);
      }

      const data: AskCheckResponse = await resp.json();
      const assistantIdx = nextTurns.length;
      const updatedTurns: AssistantTurn[] = [
        ...nextTurns,
        {
          role: "assistant",
          content: data.answer,
          referencedChecks: data.referenced_checks,
          toolCalled: data.tool_called,
        },
      ];
      setTurns(updatedTurns);
      if (data.suggested_followups?.length) {
        setFollowups(data.suggested_followups);
      }

      if (autoSpeakReplies || spokenViaMic) {
        setSpeakingTurnIdx(assistantIdx);
        const ok = speakText(data.answer, effectiveLang, voiceRate, () =>
          setSpeakingTurnIdx(null)
        );
        if (!ok) setSpeakingTurnIdx(null);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reach the guidance assistant."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(input, false);
  };

  const handleToggleMic = () => {
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }

    setErrorMsg(null);
    latestTranscriptRef.current = "";
    let submittedFromFinal = false;

    const handle = startVoiceCapture({
      language: voiceLang,
      onTranscript: (transcript, isFinal) => {
        latestTranscriptRef.current = transcript;
        setInput(transcript);
        if (isFinal && transcript.trim() && !submittedFromFinal) {
          submittedFromFinal = true;
          recognizerRef.current?.stop();
          setIsListening(false);
          void submitQuestion(transcript, true);
        }
      },
      onError: (msg) => {
        setErrorMsg(msg);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
        if (!submittedFromFinal && latestTranscriptRef.current.trim()) {
          const captured = latestTranscriptRef.current;
          latestTranscriptRef.current = "";
          void submitQuestion(captured, true);
        }
      },
    });

    if (handle) {
      recognizerRef.current = handle;
      setIsListening(true);
    }
  };

  const handleToggleSpeakTurn = (idx: number, text: string) => {
    if (speakingTurnIdx === idx) {
      stopSpeaking();
      setSpeakingTurnIdx(null);
      return;
    }
    setSpeakingTurnIdx(idx);
    const ok = speakText(text, language, voiceRate, () => setSpeakingTurnIdx(null));
    if (!ok) setSpeakingTurnIdx(null);
  };

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.assistantTitle}
        className="w-full sm:w-[480px] h-full bg-white dark:bg-[#131D31] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        {/* Top Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1526] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-navy-900 dark:bg-tealbrand-600 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                  {t.assistantTitle}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {t.assistantSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Check Scope Selector + Auto-Read Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Focused check"
              value={focusCheckId || ""}
              onChange={(e) => {
                onChangeFocusCheckId(e.target.value ? e.target.value : null);
                setFollowups([]);
              }}
              className="flex-1 min-w-[180px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="">{t.assistantAllChecks}</option>
              {result.checks.map((chk: Finding, idx: number) => {
                const title = locMap.get(chk.check_id)?.title || chk.check_id;
                return (
                  <option key={chk.check_id} value={chk.check_id}>
                    {String(idx + 1).padStart(2, "0")}. {title} ({t.statusLabels[chk.status]})
                  </option>
                );
              })}
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSpeakReplies}
                onChange={(e) => setAutoSpeakReplies(e.target.checked)}
                className="rounded border-slate-300 text-tealbrand-600 focus:ring-tealbrand-500"
              />
              <span>{t.assistantAutoSpeak}</span>
            </label>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {turns.length === 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#101929] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-tealbrand-700 dark:text-teal-300">
                <MessageSquareText className="w-4 h-4 shrink-0" />
                <span>{t.assistantSuggestedLabel}</span>
              </div>
              <div className="flex flex-col gap-2">
                {starterQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void submitQuestion(q, false)}
                    className="text-left rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#172235] hover:border-tealbrand-600 dark:hover:border-teal-400 px-3 py-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn, idx) => {
            const isUser = turn.role === "user";
            const isTurnSpeaking = speakingTurnIdx === idx;
            return (
              <div
                key={idx}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-3 text-xs sm:text-sm space-y-2 ${
                    isUser
                      ? "bg-navy-900 dark:bg-tealbrand-600 text-white"
                      : "bg-slate-100 dark:bg-[#172235] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
                  }`}
                >
                  {isUser ? (
                    <p className="leading-relaxed">{turn.content}</p>
                  ) : (
                    <>
                      {renderFormattedAnswer(turn.content)}
                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-tealbrand-700 dark:text-teal-300">
                          {turn.toolCalled ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {t.assistantGroundedBadge}
                            {turn.referencedChecks && turn.referencedChecks.length > 0
                              ? ` · ${turn.referencedChecks
                                  .map((cid) => locMap.get(cid)?.title || cid)
                                  .slice(0, 2)
                                  .join(", ")}`
                              : ""}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleSpeakTurn(idx, turn.content)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                        >
                          {isTurnSpeaking ? (
                            <>
                              <Square className="w-3 h-3 fill-current" />
                              <span>{t.stopListeningBtn}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>{t.listenSummaryBtn}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#172235] border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-3">
              <Loader2 className="w-4 h-4 text-tealbrand-600 dark:text-teal-400 animate-spin shrink-0" />
              <span>{t.assistantThinking}</span>
            </div>
          )}

          {!isLoading && turns.length > 0 && starterQuestions.length > 0 && (
            <div className="pt-1 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                {t.assistantSuggestedLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {starterQuestions.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => void submitQuestion(q, false)}
                    className="text-left rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101929] hover:border-tealbrand-600 dark:hover:border-teal-400 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
            >
              {errorMsg}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Voice + Text Input Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1526] space-y-2.5"
        >
          {/* Voice Listening Status / Mic Language Selector */}
          <div className="flex items-center justify-between gap-2 text-xs">
            {isListening ? (
              <span className="inline-flex items-center gap-2 font-semibold text-rose-600 dark:text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                {t.assistantListening}
              </span>
            ) : (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {speechSupported ? t.assistantMicStart : ""}
              </span>
            )}

            {speechSupported && (
              <div
                role="group"
                aria-label="Voice input language"
                className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] p-0.5 text-[11px]"
              >
                {(
                  [
                    { code: "en", label: "EN-IN" },
                    { code: "mr", label: "मराठी" },
                    { code: "hi", label: "हिन्दी" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setVoiceLang(opt.code)}
                    className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                      voiceLang === opt.code
                        ? "bg-navy-900 text-white dark:bg-tealbrand-500 dark:text-slate-950"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {speechSupported && (
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={isLoading}
                title={isListening ? t.assistantMicStop : t.assistantMicStart}
                aria-label={isListening ? t.assistantMicStop : t.assistantMicStart}
                className={`min-h-[42px] w-11 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                  isListening
                    ? "bg-rose-600 border-rose-600 text-white animate-pulse"
                    : "bg-white dark:bg-[#172235] border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-tealbrand-600 dark:hover:border-teal-400"
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.assistantInputPlaceholder}
              disabled={isLoading}
              maxLength={600}
              className="flex-1 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-tealbrand-600 dark:focus:border-teal-400"
            />

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label={t.assistantSendBtn}
              className="min-h-[42px] px-4 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.assistantSendBtn}</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            {t.assistantReadOnlyNote}
          </p>
        </form>
      </aside>
    </div>
  );
}
