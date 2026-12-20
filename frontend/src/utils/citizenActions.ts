import { LanguageCode, LocalizedItem, PreflightResult } from "../types";

export function buildActionChecklistText(result: PreflightResult): string {
  const locMap = new Map<string, LocalizedItem>();
  for (const item of result.localized) {
    locMap.set(item.check_id, item);
  }

  const headerTitle =
    result.language === "mr"
      ? "BeforeSubmit AI — पूर्व-तपासणी सुधारणा यादी"
      : result.language === "hi"
      ? "BeforeSubmit AI — पूर्व-जांच सुधार सूची"
      : "BeforeSubmit AI — Preflight Correction Slip";

  const countsLine =
    result.language === "mr"
      ? `स्थिती: सुधारा (${result.counts.fix}) | तपासा (${result.counts.review}) | योग्य (${result.counts.pass})`
      : result.language === "hi"
      ? `स्थिति: सुधार (${result.counts.fix}) | समीक्षा (${result.counts.review}) | सही (${result.counts.pass})`
      : `Summary: FIX (${result.counts.fix}) | REVIEW (${result.counts.review}) | PASS (${result.counts.pass})`;

  const lines: string[] = [
    headerTitle,
    `${result.scheme_name}`,
    countsLine,
    "----------------------------------------",
  ];

  const ordered = [...result.checks].sort((a, b) => {
    const rank = (s: string) => (s === "FIX" ? 0 : s === "REVIEW" ? 1 : 2);
    return rank(a.status) - rank(b.status);
  });

  for (const c of ordered) {
    const loc = locMap.get(c.check_id);
    const title = loc?.title || c.check_id;
    const action = loc?.action || c.expected;
    const statusWord =
      c.status === "FIX" ? "ACTION NEEDED" : c.status === "REVIEW" ? "REVIEW" : "VERIFIED";
    lines.push(`[${statusWord}] ${title}`);
    if (c.status !== "PASS") {
      lines.push(`  • ${c.observed}`);
      lines.push(`  → ${action}`);
    }
  }

  const sourceUrl = result.checks[0]?.source_url || "";
  lines.push("----------------------------------------");
  if (sourceUrl) {
    lines.push(`Scheme URL: ${sourceUrl}`);
  }
  lines.push(result.disclaimer);
  return lines.join("\n");
}

export function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function speakText(
  text: string,
  language: LanguageCode,
  rate: number,
  onEnd?: () => void
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  window.speechSynthesis.cancel();

  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return false;

  const utterance = new SpeechSynthesisUtterance(cleaned);
  const targetBcp47 = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
  utterance.lang = targetBcp47;
  utterance.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const exactVoice =
    voices.find((v) => v.lang.toLowerCase() === targetBcp47.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(language)) ||
    (language === "mr" ? voices.find((v) => v.lang.toLowerCase().startsWith("hi")) : undefined);

  if (exactVoice) {
    utterance.voice = exactVoice;
  }

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

// Browser Web Speech Recognition (Speech-to-Text) wrapper for en-IN / mr-IN / hi-IN
export interface SpeechRecognizerHandle {
  stop: () => void;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => BrowserSpeechRecognitionInstance) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function startVoiceCapture(options: {
  language: LanguageCode;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): SpeechRecognizerHandle | null {
  const Ctor = getSpeechRecognitionConstructor();
  if (!Ctor) {
    options.onError("Voice input is not supported in this browser. Please use Chrome or Edge, or type your question.");
    return null;
  }

  stopSpeaking();
  const recognition = new Ctor();
  recognition.lang =
    options.language === "mr" ? "mr-IN" : options.language === "hi" ? "hi-IN" : "en-IN";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: any) => {
    let combined = "";
    let hasFinal = false;
    for (let i = 0; i < event.results.length; i += 1) {
      const res = event.results[i];
      combined += res[0]?.transcript || "";
      if (res.isFinal) hasFinal = true;
    }
    if (combined.trim()) {
      options.onTranscript(combined.trim(), hasFinal);
    }
  };

  recognition.onerror = (event: any) => {
    const code = String(event?.error || "unknown");
    if (code === "not-allowed" || code === "service-not-allowed") {
      options.onError("Microphone access was blocked. Allow microphone permission in your browser address bar.");
    } else if (code === "no-speech") {
      options.onError("No speech detected. Tap the microphone and speak clearly.");
    } else if (code !== "aborted") {
      options.onError(`Voice capture error (${code}). You can still type your question below.`);
    }
  };

  recognition.onend = () => {
    options.onEnd();
  };

  try {
    recognition.start();
  } catch {
    options.onError("Could not start microphone capture.");
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
  };
}
