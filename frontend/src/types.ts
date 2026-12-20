export type LanguageCode = "en" | "mr" | "hi";
export type CheckStatus = "PASS" | "FIX" | "REVIEW";
export type ThemeMode = "light" | "dark" | "system";
export type FontScale = "normal" | "comfortable" | "large";
export type FilterTab = "ALL" | "FIX" | "REVIEW" | "PASS";

export interface UISettings {
  theme: ThemeMode;
  fontScale: FontScale;
  voiceRate: number;
  showTechnicalMeta: boolean;
}

export interface UserProfile {
  email: string;
  name: string;
  createdAt: string;
}

export interface EvidenceRef {
  doc_id: string;
  filename?: string | null;
  page: number;
  quote: string;
}

export interface Finding {
  check_id: string;
  status: CheckStatus;
  observed: string;
  expected: string;
  evidence: EvidenceRef[];
  source_url: string;
  rule_version: string;
  action_key: string;
}

export interface LocalizedItem {
  check_id: string;
  title: string;
  explanation: string;
  action: string;
}

export interface ExtractedField {
  key: string;
  value: string | number | null;
  page: number;
  evidence_quote?: string | null;
}

export interface ExtractedDocument {
  doc_id: string;
  filename: string;
  doc_type: string;
  extraction_status: "ok" | "unreadable" | "error";
  fields: ExtractedField[];
  warnings: string[];
}

export interface StatusCounts {
  pass: number;
  fix: number;
  review: number;
  total: number;
}

export interface PreflightResult {
  run_id: string;
  scheme_id: string;
  scheme_name: string;
  scope: string;
  checks: Finding[];
  counts: StatusCounts;
  language: LanguageCode;
  localized: LocalizedItem[];
  documents: ExtractedDocument[];
  disclaimer: string;
  model_used: string;
  processing_warnings: string[];
}

export interface LocalizeResponse {
  language: LanguageCode;
  localized: LocalizedItem[];
  disclaimer: string;
  warnings: string[];
}

export interface AssistantTurn {
  role: "user" | "assistant";
  content: string;
  referencedChecks?: string[];
  toolCalled?: boolean;
}

export interface AskCheckResponse {
  answer: string;
  referenced_checks: string[];
  tool_called: boolean;
  suggested_followups: string[];
  language: LanguageCode;
  model_used: string;
  advisory_note: string;
}

export interface InspectedTarget {
  fileIndex: number;
  docId?: string;
  page?: number;
  highlightQuote?: string;
  checkId?: string;
}

export interface StoredFileEntry {
  name: string;
  type: string;
  lastModified: number;
  size: number;
  blob: Blob;
}

export interface CheckHistoryEntry {
  id: string;
  userEmail: string;
  createdAt: string;
  fileNames: string[];
  result: PreflightResult;
  storedFiles?: StoredFileEntry[];
}

export type AppStep = "home" | "workspace" | "analyze" | "report" | "history";

export type SchemeCategoryFilter = "ALL" | "OPEN_EBC" | "OBC" | "SC" | "HOSTEL_MINORITY";

export interface MahaDBTScheme {
  id: string;
  filterGroup: Exclude<SchemeCategoryFilter, "ALL">;
  featured?: boolean;
  maxIncomeInr: number;
  maxBeneficiaries: number;
  capRequired: boolean;
  sourceUrl: string;
  en: {
    name: string;
    department: string;
    categoryBadge: string;
    benefit: string;
    incomeLabel: string;
    scope: string;
    requiredDocs: string[];
  };
  mr: {
    name: string;
    department: string;
    categoryBadge: string;
    benefit: string;
    incomeLabel: string;
    scope: string;
    requiredDocs: string[];
  };
  hi: {
    name: string;
    department: string;
    categoryBadge: string;
    benefit: string;
    incomeLabel: string;
    scope: string;
    requiredDocs: string[];
  };
}
