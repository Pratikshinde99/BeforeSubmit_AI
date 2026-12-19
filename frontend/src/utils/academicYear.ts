/**
 * Automatically computes the current Indian Academic Year (June–May cycle)
 * and the corresponding preceding Financial Year (April–March cycle).
 *
 * Example:
 * - Dec 2026 -> academicYear: "2026-27", previousFinancialYear: "2025-26"
 * - Jul 2027 -> academicYear: "2027-28", previousFinancialYear: "2026-27"
 * - Feb 2028 -> academicYear: "2027-28", previousFinancialYear: "2026-27"
 */
export function getCurrentAcademicCycle(now: Date = new Date()): {
  academicYear: string;
  previousFinancialYear: string;
  ayLabel: string;
  fyLabel: string;
} {
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 = Jan, 5 = Jun

  // Indian college academic session starts in June (month >= 5)
  const ayStart = month >= 5 ? year : year - 1;
  const ayEndShort = String((ayStart + 1) % 100).padStart(2, "0");

  // Preceding financial year for income certificate validity
  const fyStart = ayStart - 1;
  const fyEndShort = String(ayStart % 100).padStart(2, "0");

  const academicYear = `${ayStart}-${ayEndShort}`;
  const previousFinancialYear = `${fyStart}-${fyEndShort}`;

  return {
    academicYear,
    previousFinancialYear,
    ayLabel: `AY ${academicYear}`,
    fyLabel: `FY ${previousFinancialYear}`,
  };
}
