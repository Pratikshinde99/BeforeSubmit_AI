import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { MAHADBT_SCHEMES } from "../data/mahadbtSchemes";
import { UIStrings } from "../i18n";
import { LanguageCode, MahaDBTScheme, SchemeCategoryFilter } from "../types";
import { getCurrentAcademicCycle } from "../utils/academicYear";

interface HomeViewProps {
  userName: string;
  language: LanguageCode;
  selectedSchemeId: string;
  onSelectSchemeAndStart: (scheme: MahaDBTScheme) => void;
  t: UIStrings;
}

export function HomeView({
  userName,
  language,
  selectedSchemeId,
  onSelectSchemeAndStart,
  t,
}: HomeViewProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SchemeCategoryFilter>("ALL");
  const [activeCheckIndex, setActiveCheckIndex] = useState(0);
  const directoryRef = useRef<HTMLElement | null>(null);

  const cycle = useMemo(() => getCurrentAcademicCycle(), []);

  // Gentle live scanning highlight across the 4 positive verification steps
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveCheckIndex((prev) => (prev + 1) % 4);
    }, 2200);
    return () => window.clearInterval(timer);
  }, []);

  const activeScheme =
    MAHADBT_SCHEMES.find((s) => s.id === selectedSchemeId) || MAHADBT_SCHEMES[0];

  const filteredSchemes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MAHADBT_SCHEMES.filter((scheme) => {
      if (category !== "ALL" && scheme.filterGroup !== category) {
        return false;
      }
      if (!q) return true;
      const loc = scheme[language];
      const enLoc = scheme.en;
      const haystack = [
        loc.name,
        loc.department,
        loc.categoryBadge,
        loc.benefit,
        enLoc.name,
        enLoc.department,
        enLoc.categoryBadge,
        scheme.id,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, category, language]);

  const categories: { id: SchemeCategoryFilter; label: string }[] = [
    { id: "ALL", label: `${t.categoryAll} (${MAHADBT_SCHEMES.length})` },
    { id: "OPEN_EBC", label: t.categoryOpenEbc },
    { id: "OBC", label: t.categoryObc },
    { id: "SC", label: t.categorySc },
    { id: "HOSTEL_MINORITY", label: t.categoryHostelMinority },
  ];

  const previewItems =
    language === "mr"
      ? [
          { num: "01", label: "SSC व HSC गुणपत्रिका", status: "सज्ज" },
          { num: "02", label: "महाराष्ट्र अधिवास पुरावा", status: "सज्ज" },
          { num: "03", label: `उत्पन्नाचा दाखला (${cycle.fyLabel})`, status: "सज्ज" },
          { num: "04", label: "CAP प्रवेश वाटप पत्र", status: "सज्ज" },
        ]
      : language === "hi"
      ? [
          { num: "01", label: "SSC और HSC अंकतालिका", status: "तैयार" },
          { num: "02", label: "महाराष्ट्र अधिवास प्रमाण", status: "तैयार" },
          { num: "03", label: `आय प्रमाणपत्र (${cycle.fyLabel})`, status: "तैयार" },
          { num: "04", label: "CAP प्रवेश आवंटन पत्र", status: "तैयार" },
        ]
      : [
          { num: "01", label: "SSC & HSC Marksheets", status: "Verified" },
          { num: "02", label: "Maharashtra Domicile Proof", status: "Verified" },
          { num: "03", label: `Income Certificate (${cycle.fyLabel})`, status: "Verified" },
          { num: "04", label: "CAP Admission Allotment", status: "Verified" },
        ];

  const dynamicHeroBadge = t.heroBadge.replace(/20\d{2}-\d{2}/, cycle.academicYear);

  return (
    <div className="space-y-12 pb-6">
      {/* Animated Official Civic Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0C2340] via-[#102E52] to-[#0E4D54] text-white shadow-md border border-slate-800/60">
        {/* Crisp Vector Grid Pattern */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
        >
          <defs>
            <pattern id="civic-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#civic-grid)" />
        </svg>

        <div className="relative z-10 px-6 sm:px-10 lg:px-12 py-10 sm:py-12 grid lg:grid-cols-12 gap-8 items-center">
          {/* Hero Copy & CTAs */}
          <div className="lg:col-span-7 space-y-6 animate-rise">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-teal-200">
              <Sparkles className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>
                {t.welcomeBack} {userName.split(" ")[0]} · {dynamicHeroBadge}
              </span>
            </div>

            <div className="space-y-3.5">
              <h1 className="text-2xl sm:text-3xl lg:text-[2.35rem] font-bold leading-[1.2] tracking-tight text-white">
                {t.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-2xl">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectSchemeAndStart(activeScheme)}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-tealbrand-500 hover:bg-tealbrand-400 text-slate-950 font-bold text-sm sm:text-base inline-flex items-center gap-2 shadow-sm transition-transform active:scale-[0.99]"
              >
                <span>{t.getStartedBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  directoryRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                className="min-h-[46px] px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-colors"
              >
                {t.exploreSchemesBtn}
              </button>
            </div>

            {/* Key Platform Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15 max-w-xl">
              {t.heroStats.map((st, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="text-base sm:text-lg font-bold text-teal-300 tabular-nums">
                    {st.value}
                  </div>
                  <div className="text-xs text-slate-300 leading-snug">{st.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Clean Animated BeforeSubmit Shield & Positive Verification Showcase */}
          <div className="lg:col-span-5 animate-rise-delay-1">
            <div className="animate-float-card rounded-xl bg-[#09192F]/95 border border-slate-700/80 p-5 shadow-xl space-y-4">
              {/* Simple Header: Animated Shield Logo + "MahaDBT Pre-Submission Check" + Auto AY Pill */}
              <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-800">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 44 44"
                      className="absolute inset-0 w-10 h-10 animate-orbit-slow text-teal-400/50"
                    >
                      <circle
                        cx="22"
                        cy="22"
                        r="19"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="18 10"
                      />
                    </svg>
                    <div className="w-8 h-8 rounded-lg bg-tealbrand-600 flex items-center justify-center animate-shield-pulse">
                      <ShieldCheck className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-[0.95rem] font-bold text-white leading-tight">
                      MahaDBT Pre-Submission Check
                    </h2>
                    <span className="text-[11px] text-teal-300/90 font-medium block mt-0.5">
                      Automated Document Verification
                    </span>
                  </div>
                </div>

                <span className="whitespace-nowrap px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold tabular-nums shrink-0">
                  {cycle.ayLabel}
                </span>
              </div>

              {/* Animated Scan Beam */}
              <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-teal-400 to-transparent animate-scan-bar" />
              </div>

              {/* Positive Sequential Animated Checklist */}
              <ul className="space-y-2.5">
                {previewItems.map((item, idx) => {
                  const isScanning = idx === activeCheckIndex;
                  return (
                    <li
                      key={item.num}
                      className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 text-xs transition-all duration-300 ${
                        isScanning
                          ? "bg-teal-950/50 border-teal-500/60 translate-x-0.5"
                          : "bg-slate-900/90 border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums transition-colors ${
                            isScanning
                              ? "bg-tealbrand-500 text-slate-950"
                              : "bg-slate-800 text-teal-300"
                          }`}
                        >
                          {item.num}
                        </span>
                        <span className="font-medium text-slate-100 truncate">
                          {item.label}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-semibold shrink-0 transition-colors ${
                          isScanning
                            ? "bg-teal-500/20 text-teal-200 border-teal-400/50"
                            : "bg-emerald-950/90 text-emerald-300 border-emerald-800"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {item.status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Searchable Maharashtra MahaDBT Schemes Directory */}
      <section
        ref={directoryRef}
        id="scheme-directory"
        className="space-y-6 animate-rise-delay-2"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {t.directoryTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.directorySubtitle}
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-96 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-tealbrand-600 dark:focus:border-teal-400 shadow-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                  active
                    ? "bg-navy-900 text-white border-navy-900 dark:bg-tealbrand-500 dark:text-slate-950 dark:border-tealbrand-500"
                    : "bg-white dark:bg-[#172235] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:border-tealbrand-600 dark:hover:border-teal-400"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Scheme Cards Grid */}
        {filteredSchemes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-14 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              {t.noSchemesFound}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("ALL");
              }}
              className="text-xs font-semibold text-tealbrand-700 dark:text-teal-400 hover:underline"
            >
              {t.categoryAll} →
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filteredSchemes.map((scheme, index) => {
              const loc = scheme[language];
              const isSelected = scheme.id === selectedSchemeId;
              return (
                <article
                  key={scheme.id}
                  className={`rounded-xl border p-5 sm:p-6 flex flex-col justify-between gap-5 bg-white dark:bg-[#172235] transition-all hover:shadow-md ${
                    isSelected
                      ? "border-tealbrand-600 dark:border-teal-400 ring-1 ring-tealbrand-600/30 dark:ring-teal-400/30"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-navy-900 dark:text-teal-300 font-bold text-xs flex items-center justify-center tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[230px]">{loc.department}</span>
                      </div>

                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/70 text-tealbrand-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        {loc.categoryBadge}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {loc.name}
                    </h3>

                    <div className="grid sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                      <div className="rounded-lg bg-slate-50 dark:bg-[#101929] border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-0.5">
                        <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                          <IndianRupee className="w-3 h-3 text-tealbrand-600 dark:text-teal-400" />
                          {t.incomeLimitLabel}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 block tabular-nums">
                          {loc.incomeLabel}
                        </span>
                      </div>

                      <div className="rounded-lg bg-slate-50 dark:bg-[#101929] border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-0.5">
                        <span className="text-slate-500 dark:text-slate-400 font-medium block">
                          {t.benefitLabel}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block line-clamp-2">
                          {loc.benefit}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                        {t.docsCheckedLabel}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {loc.requiredDocs.map((docName, dIdx) => (
                          <span
                            key={dIdx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 text-xs font-medium"
                          >
                            {docName.replace(/FY 20\d{2}-\d{2}/, cycle.fyLabel)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <a
                      href={scheme.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-tealbrand-700 dark:text-slate-400 dark:hover:text-teal-300"
                    >
                      <span>{t.officialSourceLabel}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onSelectSchemeAndStart(scheme)}
                      className="min-h-[38px] px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>{t.selectSchemeBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
