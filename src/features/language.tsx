"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { precision, type Currency } from "../domains/money";
import { languages } from "./messages";
import { Select } from "../ui/select";

function current() {
  try {
    return localStorage.getItem("whohad:language") === "fr" ? languages.fr : languages.en;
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
        aria-label={t("language")}
        value={key}
        onChange={(e) => {
          try {
            localStorage.setItem("whohad:language", e.target.value);
            window.dispatchEvent(new Event("whohad-language"));
            setFailed(false);
          } catch {
            setFailed(true);
          }
        }}
      >
        <option value="en">English</option>
        <option value="fr">Français</option>
      </Select>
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
      <label
        htmlFor="default-currency"
        className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium"
      >
        {t("defaultCurrency")}
        <Select
          id="default-currency"
          className="ml-auto w-32"
          value={currency}
          onChange={(e) => {
            try {
              localStorage.setItem("whohad:currency", e.target.value);
              setCurrency(e.target.value as Currency);
            } catch {
              setFailed(true);
            }
          }}
        >
          {Object.keys(precision).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </label>
      <label
        htmlFor="appearance"
        className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium"
      >
        {t("theme")}
        <Select
          id="appearance"
          className="ml-auto w-32"
          value={theme}
          onChange={(e) => {
            try {
              localStorage.setItem("whohad:theme", e.target.value);
              setTheme(e.target.value);
              applyTheme();
            } catch {
              setFailed(true);
            }
          }}
        >
          <option value="system">{t("system")}</option>
          <option value="light">{t("light")}</option>
          <option value="dark">{t("dark")}</option>
        </Select>
      </label>
      {failed && <p role="status">{t("storage")}</p>}
    </section>
  );
}
function applyTheme() {
  try {
    const value = localStorage.getItem("whohad:theme");
    document.documentElement.style.colorScheme =
      value === "dark" || value === "light" ? value : "light dark";
  } catch {}
}
export function Theme() {
  useEffect(applyTheme, []);
  return null;
}
