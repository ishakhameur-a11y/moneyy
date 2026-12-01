import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

export const LANGUAGES = ["ar", "en"] as const;
export type Language = (typeof LANGUAGES)[number];
export type Direction = "rtl" | "ltr";

export const DEFAULT_LANGUAGE: Language = "ar";

// Kept apart from the app data: the language provider runs before the store.
export const LANGUAGE_STORAGE_KEY = "money-app:lang";

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

export const DIRECTION: Record<Language, Direction> = {
  ar: "rtl",
  en: "ltr",
};

export type Messages = typeof ar;

// Dot-separated path to every string in the messages file, e.g. "nav.home".
type Paths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type MessageKey = Paths<Messages>;

// en.json must have the same shape as ar.json, otherwise this line fails to compile.
export const MESSAGES: Record<Language, Messages> = { ar, en };
