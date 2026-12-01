import { MESSAGES, type Language } from "@/lib/i18n/config";
import type { Currency, MainCurrency, SpendingPeriod } from "./types";

// Latin digits in both languages.
const LOCALES: Record<Language, string> = {
  ar: "ar-DZ-u-nu-latn",
  en: "en-US",
};

const FRACTION_DIGITS: Record<Currency | MainCurrency, number> = { DZD: 0, SAR: 2, USD: 2 };

// The "DZD" amounts of the app are in the main currency. The store keeps this in step with the
// saved settings before its children render, so every formatMoney(..., "DZD", ...) follows it.
let activeMainCurrency: MainCurrency = "DZD";

export function setActiveMainCurrency(currency: MainCurrency): void {
  activeMainCurrency = currency;
}

export function resolveCurrency(currency: Currency): Currency | MainCurrency {
  return currency === "DZD" ? activeMainCurrency : currency;
}

const MINUS = "\u2212";
const NO_BREAK_SPACE = "\u00A0";

const numberFormats = new Map<string, Intl.NumberFormat>();

function getNumberFormat(language: Language, digits: number): Intl.NumberFormat {
  const key = `${language}:${digits}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(LOCALES[language], {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    numberFormats.set(key, format);
  }
  return format;
}

/**
 * DZD: no decimals, symbol after the number. USD: two decimals, "$" before the number.
 * Render the result inside an element with dir="ltr" (see <Money>).
 */
export function formatMoney(
  amount: number,
  currency: Currency,
  language: Language,
  { signed = false }: { signed?: boolean } = {},
): string {
  const resolved = resolveCurrency(currency);
  const digits = FRACTION_DIGITS[resolved];
  const isZero = Math.round(Math.abs(amount) * 10 ** digits) === 0;
  const sign = isZero ? "" : amount < 0 ? MINUS : signed ? "+" : "";
  const body = getNumberFormat(language, digits).format(Math.abs(amount));
  const symbol = MESSAGES[language].currency[resolved];

  return currency === "USD"
    ? `${sign}${symbol}${body}`
    : `${sign}${body}${NO_BREAK_SPACE}${symbol}`;
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

function getDateFormat(language: Language, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${language}:${JSON.stringify(options)}`;
  let format = dateFormats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(LOCALES[language], options);
    dateFormats.set(key, format);
  }
  return format;
}

const DAY_MONTH: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };

/** Day + short month in the language's own month names (e.g. "Nov 5" in English). */
export function formatDate(value: string | Date, language: Language): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return getDateFormat(language, DAY_MONTH).format(date);
}

export function formatWeekday(date: Date, language: Language): string {
  return getDateFormat(language, { weekday: "short" }).format(date);
}

export function formatMonthShort(date: Date, language: Language): string {
  return getDateFormat(language, { month: "short" }).format(date);
}

/** Full date and 24-hour time. */
export function formatDateTime(iso: string, language: Language): string {
  return getDateFormat(language, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/** The label under the chart total: one day, a 7-day range, or a month. `end` is exclusive. */
export function formatBucketRange(
  period: SpendingPeriod,
  start: Date,
  end: Date,
  language: Language,
): string {
  if (period === "daily") {
    return getDateFormat(language, { weekday: "long", day: "numeric", month: "long" }).format(start);
  }
  if (period === "weekly") {
    const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    return getDateFormat(language, DAY_MONTH).formatRange(start, lastDay);
  }
  return getDateFormat(language, { month: "long", year: "numeric" }).format(start);
}

/** Fills {name} placeholders in a translated sentence. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

/**
 * Reads the amount field: Latin or Arabic-Indic digits, "." or "," as the decimal mark,
 * at most two decimals (so "100,000" is rejected instead of silently becoming 100).
 * Returns null unless the value is a number greater than 0.
 */
export function parseAmount(input: string): number | null {
  const text = input
    .trim()
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[,\u060C\u066B]/g, ".");

  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(text)) return null;

  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * An optional amount that may be zero (an opening balance): empty text or a zero is 0,
 * otherwise the same rules as parseAmount. null when the text isn't a valid amount.
 */
export function parseOptionalAmount(input: string): number | null {
  if (input.trim() === "") return 0;
  const value = parseAmount(input);
  if (value !== null) return value;
  return /^\s*[0\u0660\u06F0]+([.,\u060C\u066B][0\u0660\u06F0]{0,2})?\s*$/.test(input) ? 0 : null;
}

/** YYYY-MM-DD in the device's time zone (for file names). */
export function formatFileDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
