import React, { createContext, useContext, useEffect, useState } from "react";

const DarkModeContext = createContext({ isDark: false, toggleDark: () => {} });

export function DarkModeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("darkMode") === "true";
    if (saved) document.body.classList.add("dark");
    return saved;
  });

  useEffect(() => {
    localStorage.setItem("darkMode", String(isDark));
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  return (
    <DarkModeContext.Provider value={{ isDark, toggleDark: () => setIsDark((d) => !d) }}>
      {children}
    </DarkModeContext.Provider>
  );
}

export function useDark() {
  return useContext(DarkModeContext);
}
