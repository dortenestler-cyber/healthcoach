"use client";

import { useCallback, useEffect, useState } from "react";

// Helle Ansicht nur am Computer (ab 768 px, siehe globals.css); auf dem iPhone bleibt die App dunkel.
const KEY = "hc-theme";
export type Theme = "dark" | "light";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);
  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    setTheme(next);
  }, []);
  return { theme, toggle };
}

// Läuft vor dem ersten Bild (layout.tsx), damit nichts aufblitzt
export const THEME_INIT = `try{if(localStorage.getItem("${KEY}")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;
