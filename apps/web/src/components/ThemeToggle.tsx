import { Moon, Sun } from "lucide-react";
import { toggleTheme, useTheme } from "../lib/theme";

export default function ThemeToggle() {
    const dark = useTheme() === "dark";
    const label = dark ? "Switch to light mode" : "Switch to dark mode";

    return (
        <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={label} title={label}>
            {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
    );
}
