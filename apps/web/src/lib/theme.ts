import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark";

// index.html sets data-theme before the first paint, so the page never flashes.
const root = document.documentElement;
const listeners = new Set<() => void>();

function getTheme(): Theme {
    return root.dataset.theme === "dark" ? "dark" : "light";
}

function setTheme(theme: Theme) {
    root.dataset.theme = theme;
    try {
        localStorage.setItem("theme", theme);
    } catch {
        // storage can be blocked; the theme then lasts until the page is reloaded
    }
    listeners.forEach((notify) => notify());
}

/** Switches the theme and wipes the new one in from left to right. */
export function toggleTheme() {
    const next: Theme = getTheme() === "dark" ? "light" : "dark";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (calm || !document.startViewTransition) {
        setTheme(next);
        return;
    }

    const transition = document.startViewTransition(() => flushSync(() => setTheme(next)));
    transition.ready
        .then(() => {
            root.animate(
                { clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"] },
                { duration: 550, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
            );
        })
        .catch(() => {
            // the browser skipped the animation; the theme has still changed
        });
}

function subscribe(notify: () => void) {
    listeners.add(notify);
    return () => listeners.delete(notify);
}

export function useTheme(): Theme {
    return useSyncExternalStore(subscribe, getTheme);
}
