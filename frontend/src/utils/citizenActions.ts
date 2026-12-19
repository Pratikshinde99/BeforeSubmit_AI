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

  const utterance = new SpeechSynthesisUtterance(text);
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
