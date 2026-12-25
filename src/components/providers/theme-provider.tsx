"use client";

import * as React from "react";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

function applyThemeClass(theme: Theme, disableTransitionOnChange: boolean) {
  const root = document.documentElement;
  let styleEl: HTMLStyleElement | null = null;

  if (disableTransitionOnChange) {
    styleEl = document.createElement("style");
    styleEl.appendChild(
      document.createTextNode(
        "*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}"
      )
    );
    document.head.appendChild(styleEl);
  }

  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  if (styleEl) {
    // Force reflow so transition suppression applies cleanly during class toggle
    void window.getComputedStyle(document.body);
    window.setTimeout(() => styleEl?.remove(), 1);
  }
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  storageKey = "theme",
  disableTransitionOnChange = false,
}: {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
  disableTransitionOnChange?: boolean;
}) {
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "light" || stored === "dark") {
        setThemeState(stored);
        applyThemeClass(stored, false);
        return;
      }
      const isDark = document.documentElement.classList.contains("dark");
      setThemeState(isDark ? "dark" : defaultTheme);
    } catch {
      // ignore storage access errors
    }
  }, [defaultTheme, storageKey]);

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== storageKey) return;
      const next: Theme = e.newValue === "dark" ? "dark" : defaultTheme;
      setThemeState(next);
      applyThemeClass(next, disableTransitionOnChange);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [defaultTheme, disableTransitionOnChange, storageKey]);

  const setTheme = React.useCallback(
    (next: Theme) => {
      setThemeState(next);
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // ignore storage access errors
      }
      applyThemeClass(next, disableTransitionOnChange);
    },
    [disableTransitionOnChange, storageKey]
  );

  const value = React.useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme: theme, setTheme }),
    [theme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
