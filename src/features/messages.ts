import { createTranslator } from "use-intl/core";
import en from "../messages/en.json";
import fr from "../messages/fr.json";
import ja from "../messages/ja.json";
import ko from "../messages/ko.json";
import zhCN from "../messages/zh-CN.json";
import zhTW from "../messages/zh-TW.json";

function language(key: string, locale: string, label: string, messages: typeof en) {
  return { key, locale, label, messages, t: createTranslator({ locale, messages }) };
}
export const languages = {
  en: language("en", "en-AU", "English", en),
  fr: language("fr", "fr-FR", "Français", fr),
  ko: language("ko", "ko-KR", "한국어", ko),
  ja: language("ja", "ja-JP", "日本語", ja),
  zhCN: language("zh-CN", "zh-CN", "简体中文", zhCN),
  zhTW: language("zh-TW", "zh-TW", "繁體中文", zhTW),
};
export function formatDate(date: string | undefined, locale: string) {
  if (!date) return "";
  const value = new Date(`${date}T12:00:00`);
  return Number.isNaN(value.getTime())
    ? date
    : value.toLocaleDateString(locale, { dateStyle: "medium" });
}
