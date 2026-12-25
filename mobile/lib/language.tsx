import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { closestLang, Lang, STRINGS, Strings } from "./strings";

const APP_KEY = "freesurf_language";
const PDF_KEY = "freesurf_pdf_language";

type LanguageState = {
  lang: Lang;
  t: Strings;
  setLang: (lang: Lang) => void;
  /** The language of the invoice itself, for clients who read another one. */
  pdfLang: Lang;
  setPdfLang: (lang: Lang) => void;
  /** The language page is open: on the first launch, or from the menu. */
  choosing: boolean;
  openChooser: () => void;
  closeChooser: () => void;
};

const LanguageContext = createContext<LanguageState | null>(null);

function saved(value: string | null): Lang | null {
  return value && value in STRINGS ? (value as Lang) : null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [lang, setLang] = useState<Lang>(() => closestLang(Intl.DateTimeFormat().resolvedOptions().locale));
  const [pdfChoice, setPdfChoice] = useState<Lang | null>(null);
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(APP_KEY), AsyncStorage.getItem(PDF_KEY)])
      .then(([app, pdf]) => {
        const chosen = saved(app);
        if (chosen) setLang(chosen);
        else setChoosing(true);
        setPdfChoice(saved(pdf));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const value = useMemo<LanguageState>(() => ({
    lang,
    t: STRINGS[lang],
    setLang,
    pdfLang: pdfChoice ?? lang,
    setPdfLang: (next) => {
      setPdfChoice(next);
      AsyncStorage.setItem(PDF_KEY, next).catch(() => {});
    },
    choosing,
    openChooser: () => setChoosing(true),
    closeChooser: () => {
      setChoosing(false);
      AsyncStorage.setItem(APP_KEY, lang).catch(() => {});
    },
  }), [lang, pdfChoice, choosing]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: "#f4f1ea" }} />;
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageState {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage needs LanguageProvider");
  return value;
}
