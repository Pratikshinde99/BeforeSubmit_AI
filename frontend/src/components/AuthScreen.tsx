import { FormEvent, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { UIStrings } from "../i18n";
import { LanguageCode, UserProfile } from "../types";
import { registerAccount, signInAccount } from "../utils/userStore";

interface AuthScreenProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  isDarkActive: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (user: UserProfile) => void;
  t: UIStrings;
}

export function AuthScreen({
  language,
  onLanguageChange,
  isDarkActive,
  onToggleTheme,
  onAuthenticated,
  t,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === "signup") {
      const res = registerAccount(name, email, password);
      if (!res.ok) {
        setErrorMsg(res.errorKey === "exists" ? t.authErrExists : t.authErrInvalid);
        return;
      }
      onAuthenticated(res.user);
    } else {
      const res = signInAccount(email, password);
      if (!res.ok) {
        if (res.errorKey === "not_found") {
          setErrorMsg(t.authErrNotFound);
        } else if (res.errorKey === "wrong_password") {
          setErrorMsg(t.authErrWrongPassword);
        } else {
          setErrorMsg(t.authErrInvalid);
        }
        return;
      }
      onAuthenticated(res.user);
    }
  };

  return (
    <div
      data-lang={language}
      className="min-h-screen grid lg:grid-cols-12 bg-white dark:bg-[#0B111E] text-slate-900 dark:text-slate-100"
    >
      {/* Left 6 Cols: Sharp Production Brand & Trust Showcase */}
      <section className="lg:col-span-6 bg-[#0B172A] text-white px-6 sm:px-12 lg:px-16 py-10 sm:py-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-tealbrand-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight block leading-none">
              {t.appName}
            </span>
            <span className="text-xs text-slate-400 mt-1 block">{t.tagline}</span>
          </div>
        </div>

        <div className="my-10 lg:my-0 space-y-8 max-w-lg">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-white">
              {t.authHeadline}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {t.authSubheadline}
            </p>
          </div>

          <div className="space-y-5 border-t border-slate-800 pt-7">
            {t.authPillars.map((pillar, idx) => (
              <div key={idx} className="flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-white">{pillar.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span>English</span>
          <span>·</span>
          <span>मराठी</span>
          <span>·</span>
          <span>हिन्दी</span>
        </div>
      </section>

      {/* Right 6 Cols: Clean Sign In / Create Account Form */}
      <section className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 lg:px-16 py-8 sm:py-12">
        {/* Top Utility Controls */}
        <div className="flex items-center justify-end gap-2">
          <div
            role="group"
            aria-label={t.chooseLanguage}
            className="flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-[#111927] border border-slate-200 dark:border-slate-800"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1" />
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
                onClick={() => onLanguageChange(opt.code)}
                className={`min-h-[30px] px-2.5 py-0.5 rounded text-xs font-semibold transition-colors ${
                  language === opt.code
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-teal-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkActive ? t.themeLight : t.themeDark}
            className="min-h-[34px] w-9 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300"
          >
            {isDarkActive ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Centered Form */}
        <div className="w-full max-w-md mx-auto my-auto py-8 space-y-6">
          {/* Underline Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={`pb-3 pr-6 text-sm font-semibold border-b-2 transition-colors ${
                mode === "signin"
                  ? "border-tealbrand-600 dark:border-teal-400 text-slate-900 dark:text-white"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {t.signInTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
              className={`pb-3 px-6 text-sm font-semibold border-b-2 transition-colors ${
                mode === "signup"
                  ? "border-tealbrand-600 dark:border-teal-400 text-slate-900 dark:text-white"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {t.signUpTab}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.fullNameLabel}
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.fullNamePlaceholder}
                    className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111927] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-tealbrand-600 dark:focus:border-teal-400"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111927] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-tealbrand-600 dark:focus:border-teal-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111927] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-tealbrand-600 dark:focus:border-teal-400"
                />
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-xs font-medium text-red-800 dark:text-red-200 space-y-1.5"
              >
                <p>{errorMsg}</p>
                {mode === "signin" && errorMsg === t.authErrNotFound && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setErrorMsg(null);
                    }}
                    className="underline font-semibold text-red-900 dark:text-red-100"
                  >
                    {t.signUpTab} →
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-navy-900 hover:bg-navy-800 dark:bg-tealbrand-600 dark:hover:bg-tealbrand-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{mode === "signup" ? t.signUpSubmit : t.signInSubmit}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setErrorMsg(null);
              }}
              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-tealbrand-700 dark:hover:text-teal-300"
            >
              {mode === "signin" ? t.authSwitchToSignUp : t.authSwitchToSignIn}
            </button>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
          {t.footerNote}
        </div>
      </section>
    </div>
  );
}
