import { Monitor, Moon, RotateCcw, Sun, X } from "lucide-react";
import { UIStrings } from "../i18n";
import { FontScale, ThemeMode, UISettings } from "../types";

interface SettingsPopoverProps {
  settings: UISettings;
  onChange: (next: UISettings) => void;
  onReset: () => void;
  onClose: () => void;
  t: UIStrings;
}

export function SettingsPopover({
  settings,
  onChange,
  onReset,
  onClose,
  t,
}: SettingsPopoverProps) {
  const themes: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: "light", label: t.themeLight, icon: Sun },
    { value: "dark", label: t.themeDark, icon: Moon },
    { value: "system", label: t.themeSystem, icon: Monitor },
  ];

  const scales: { value: FontScale; label: string }[] = [
    { value: "normal", label: t.scaleNormal },
    { value: "comfortable", label: t.scaleComfortable },
    { value: "large", label: t.scaleLarge },
  ];

  const rates = [
    { value: 0.9, label: "0.9×" },
    { value: 1.0, label: "1.0×" },
    { value: 1.15, label: "1.15×" },
  ];

  return (
    <div
      role="dialog"
      aria-label={t.settingsTitle}
      className="absolute right-0 top-full mt-2 w-80 z-50 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-xl p-4 space-y-4"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
        <h3 className="text-sm font-semibold tracking-tight">{t.settingsTitle}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Appearance Theme */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.themeLabel}
        </label>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-md bg-slate-100 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800">
          {themes.map(({ value, label, icon: Icon }) => {
            const active = settings.theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ ...settings, theme: value })}
                className={`min-h-[34px] px-2 py-1 rounded text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? "bg-white dark:bg-slate-800 text-navy-900 dark:text-teal-300 shadow-sm border border-slate-200/80 dark:border-slate-700"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reading Scale */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.fontScaleLabel}
        </label>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-md bg-slate-100 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800">
          {scales.map(({ value, label }) => {
            const active = settings.fontScale === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ ...settings, fontScale: value })}
                className={`min-h-[34px] px-2 py-1 rounded text-xs font-medium transition-colors ${
                  active
                    ? "bg-white dark:bg-slate-800 text-navy-900 dark:text-teal-300 shadow-sm border border-slate-200/80 dark:border-slate-700"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice Guidance Speed */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.voiceSpeedLabel}
        </label>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-md bg-slate-100 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800">
          {rates.map(({ value, label }) => {
            const active = Math.abs(settings.voiceRate - value) < 0.02;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ ...settings, voiceRate: value })}
                className={`min-h-[32px] px-2 py-1 rounded text-xs font-mono font-medium transition-colors ${
                  active
                    ? "bg-white dark:bg-slate-800 text-navy-900 dark:text-teal-300 shadow-sm border border-slate-200/80 dark:border-slate-700"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Technical Metadata Toggle */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {t.technicalMetaLabel}
          </div>
          <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {t.technicalMetaDesc}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.showTechnicalMeta}
          onClick={() =>
            onChange({ ...settings, showTechnicalMeta: !settings.showTechnicalMeta })
          }
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            settings.showTechnicalMeta
              ? "bg-tealbrand-600 dark:bg-tealbrand-500"
              : "bg-slate-300 dark:bg-slate-700"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              settings.showTechnicalMeta ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.resetSettings}</span>
        </button>
      </div>
    </div>
  );
}
