"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { precision, type Currency } from "../domains/money";
import { languages } from "./messages";
import { Select } from "../ui/select";

export const currencies = Object.keys(precision).map((value) => ({ value, label: value }));
const options = Object.values(languages).map(({ key, label }) => ({
  value: key,
  label,
  lang: key,
}));

function current() {
  try {
    const saved = localStorage.getItem("whohad:language");
    return Object.values(languages).find(({ key }) => key === saved) ?? languages.en;
  } catch {
    return languages.en;
  }
}
function subscribe(render: () => void) {
  window.addEventListener("whohad-language", render);
  window.addEventListener("storage", render);
  return () => {
    window.removeEventListener("whohad-language", render);
    window.removeEventListener("storage", render);
  };
}
export function useLanguage() {
  return useSyncExternalStore(subscribe, current, () => languages.en);
}
export function Language() {
  const { key, t } = useLanguage();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    document.documentElement.lang = key;
  }, [key]);
  return (
    <>
      <Select
        label={t("language")}
        className="w-29"
        items={options}
        value={key}
        onChange={(value) => {
          try {
            localStorage.setItem("whohad:language", value);
            window.dispatchEvent(new Event("whohad-language"));
            setFailed(false);
          } catch {
            setFailed(true);
          }
        }}
      />
      {failed && <p role="status">{t("storage")}</p>}
    </>
  );
}
export function defaultCurrency(): Currency {
  try {
    const code = localStorage.getItem("whohad:currency");
    if (code && Object.hasOwn(precision, code)) return code as Currency;
  } catch {}
  return "AUD";
}
export function Preferences() {
  const { t } = useLanguage();
  const [currency, setCurrency] = useState<Currency>("AUD");
  const [theme, setTheme] = useState("system");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setCurrency(defaultCurrency());
    try {
      setTheme(localStorage.getItem("whohad:theme") || "system");
    } catch {
      setFailed(true);
    }
  }, []);
  return (
    <section className="mb-6 grid gap-3 border-b border-border pb-6">
      <h2 className="text-xl font-semibold">{t("device")}</h2>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
        {t("defaultCurrency")}
        <Select
          label={t("defaultCurrency")}
          items={currencies}
          className="ml-auto w-32"
          value={currency}
          onChange={(value) => {
            try {
              localStorage.setItem("whohad:currency", value);
              setCurrency(value as Currency);
            } catch {
              setFailed(true);
            }
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
        {t("theme")}
        <Select
          label={t("theme")}
          items={(["system", "light", "dark"] as const).map((value) => ({
            value,
            label: t(value),
          }))}
          className="ml-auto w-32"
          value={theme}
          onChange={(value) => {
            try {
              localStorage.setItem("whohad:theme", value);
              setTheme(value);
              applyTheme();
            } catch {
              setFailed(true);
            }
          }}
        />
      </div>
      {failed && <p role="status">{t("storage")}</p>}
    </section>
  );
}
function applyTheme() {
  try {
    const value = localStorage.getItem("whohad:theme");
    if (value === "light" || value === "dark")
      document.documentElement.style.setProperty("--logo-invert", value === "dark" ? "1" : "0");
    else document.documentElement.style.removeProperty("--logo-invert");
    document.documentElement.style.colorScheme =
      value === "dark" || value === "light" ? value : "light dark";
  } catch {}
}
export function Theme() {
  useEffect(applyTheme, []);
  return null;
}
