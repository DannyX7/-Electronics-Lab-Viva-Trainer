import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "voltviva_theme";

export const THEMES = [
  {
    id: "sunset-light",
    name: "Sunset Light",
    mode: "Light",
    desc: "Clean white cards + orange-pink flow",
    swatch: "linear-gradient(135deg, #f97316, #f43f5e, #ec4899)",
  },
  {
    id: "sunset-dark",
    name: "Sunset Dark",
    mode: "Dark",
    desc: "Deep slate + glowing orange-pink flow",
    swatch: "linear-gradient(135deg, #ff7e29, #ff3d81, #be185d)",
  },
  {
    id: "peach-daylight",
    name: "Peach Blossom",
    mode: "Light",
    desc: "Warm ivory + apricot-flamingo flow",
    swatch: "linear-gradient(135deg, #fb923c, #fb7185, #f472b6)",
  },
  {
    id: "ember-night",
    name: "Ember Night",
    mode: "Dark",
    desc: "Charcoal plum + ember-magenta flow",
    swatch: "linear-gradient(135deg, #ff6b2b, #f43f5e, #d946ef)",
  },
];

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (THEMES.some((t) => t.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return "sunset-light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
