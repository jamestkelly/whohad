import { createTranslator } from "use-intl/core";
import en from "../messages/en.json";
import fr from "../messages/fr.json";

function language(key: string, locale: string, messages: typeof en) {
  return { key, locale, t: createTranslator({ locale, messages }) };
}
export const languages = { en: language("en", "en-AU", en), fr: language("fr", "fr-FR", fr) };
export function formatDate(date: string | undefined, locale: string) {
  if (!date) return "";
  const value = new Date(`${date}T12:00:00`);
  return Number.isNaN(value.getTime())
    ? date
    : value.toLocaleDateString(locale, { dateStyle: "medium" });
}
