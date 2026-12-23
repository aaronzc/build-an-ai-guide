import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "./types";
import en from "./en.json";

export type { Dictionary, PageDict, Block, Part } from "./types";

const DICTS: Record<Locale, Dictionary> = {
  en: en as unknown as Dictionary,
};

export function getMessages(locale: Locale): Dictionary {
  return DICTS[locale] ?? DICTS.en;
}

export function fillVars(
  text: string,
  vars: Record<string, string | number>,
): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = vars[key];
    return v === undefined ? `{${key}}` : String(v);
  });
}
