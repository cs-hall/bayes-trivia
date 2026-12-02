import React from "react";
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from "../styles/foundation";
import * as styles from "../styles/theme-toggle.css";

type Theme = "light" | "dark";

/**
 * Runs in <head> before first paint, so a stored choice applies without a
 * flash of the other theme.
 */
export const THEME_BOOT_SCRIPT = [
  "(function(){try{",
  `var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});`,
  "if(t==='light'||t==='dark')",
  `document.documentElement.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},t);`,
  "}catch(e){}})();",
].join("");

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function currentTheme(): Theme {
  const forced = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return forced === "light" || forced === "dark" ? forced : systemTheme();
}

/** Switches between light and dark; fixed at the top right of every page. */
export default function ThemeToggle() {
  const [theme, setTheme] = React.useState<Theme | null>(null);

  React.useEffect(() => {
    setTheme(currentTheme());
    // Follow the system while the player hasn't picked a theme.
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setTheme(currentTheme());
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const toggle = () => {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute(THEME_ATTRIBUTE, next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies
      // for this visit.
    }
    setTheme(next);
  };

  const label =
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      aria-label={label}
      className={styles.toggle}
      onClick={toggle}
      title={label}
      type="button"
    >
      {theme === "dark" ? (
        // Sun: tap for light.
        <svg aria-hidden="true" viewBox="0 0 24 24" className={styles.icon}>
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" />
        </svg>
      ) : (
        // Moon: tap for dark.
        <svg aria-hidden="true" viewBox="0 0 24 24" className={styles.icon}>
          <path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z" />
        </svg>
      )}
    </button>
  );
}
