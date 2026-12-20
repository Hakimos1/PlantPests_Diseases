// Keyboard-driven search overlay.
// Adapted from "Command Palette" by ddoemonn:
// https://21st.dev/@ddoemonn/components/command-palette
// Changes: project colours and fonts in CommandPalette.css, an icon per row,
// and items marked `always` (results the server already matched) skip the local ranking.
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import "./CommandPalette.css";

const CELL = { type: "spring", stiffness: 520, damping: 34, mass: 0.45 } as const;
const CROSSFADE = { type: "spring", stiffness: 260, damping: 34, mass: 0.8 } as const;
const BOUNDARY = /[\s\-_/.:]/;
const ROW = 44;
const GAP = 2;
const PAD = 6;

export type CommandItem = {
    id: string;
    label: string;
    hint?: string;
    keywords?: string;
    icon?: ReactNode;
    /** Already matched elsewhere (e.g. by the server): always listed, after local matches. */
    always?: boolean;
};

function scoreOne(text: string, query: string): number {
    const t = text.toLowerCase();
    let cursor = 0;
    let total = 0;
    let streak = 0;

    for (let i = 0; i < query.length; i++) {
        const at = t.indexOf(query[i], cursor);
        if (at < 0) return -1;
        streak = at === cursor && i > 0 ? streak + 1 : 0;
        total += 2 + streak * 4;
        if (at === 0) total += 12;
        else if (BOUNDARY.test(t[at - 1])) total += 8;
        cursor = at + 1;
    }

    return total;
}

function rank(items: CommandItem[], query: string): CommandItem[] {
    const q = query.trim().toLowerCase();
    if (!q) return items.filter((i) => !i.always);

    const scored: { item: CommandItem; score: number; order: number }[] = [];
    const fixed: CommandItem[] = [];

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.always) {
            fixed.push(item);
            continue;
        }
        // only list items that contain the typed text; the fuzzy score then orders them
        const inLabel = item.label.toLowerCase().includes(q);
        const inKeywords = item.keywords?.toLowerCase().includes(q) ?? false;
        if (!inLabel && !inKeywords) continue;
        const direct = inLabel ? scoreOne(item.label, q) : -1;
        const aliased = inKeywords ? scoreOne(item.keywords!, q) - 3 : -1;
        const best = Math.max(direct, aliased);
        scored.push({ item, score: best - item.label.length * 0.05, order: i });
    }

    scored.sort((a, b) => b.score - a.score || a.order - b.order);
    return [...scored.map((s) => s.item), ...fixed];
}

function useCommandPalette(items: CommandItem[], query: string, onSelect: (item: CommandItem) => void, onDismiss?: () => void) {
    const [pinned, setPinned] = useState<string | null>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const pointer = useRef({ x: -1, y: -1 });

    const results = useMemo(() => rank(items, query), [items, query]);
    const activeId = results.some((r) => r.id === pinned) ? pinned : (results[0]?.id ?? null);
    const activeIndex = results.findIndex((r) => r.id === activeId);

    useEffect(() => {
        if (listRef.current) listRef.current.scrollTop = 0;
    }, [query]);

    const reveal = (index: number) => {
        const list = listRef.current;
        const row = list?.children[index];
        if (!list || !(row instanceof HTMLElement)) return;
        const top = row.offsetTop - PAD;
        const bottom = row.offsetTop + row.offsetHeight + PAD;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    };

    const jump = (index: number) => {
        if (results.length === 0) return;
        const next = Math.max(0, Math.min(results.length - 1, index));
        setPinned(results[next].id);
        reveal(next);
    };

    const move = (delta: number) => {
        if (results.length === 0) return;
        const from = activeIndex < 0 ? 0 : activeIndex;
        jump((from + delta + results.length) % results.length);
    };

    const run = (item?: CommandItem) => {
        const target = item ?? results.find((r) => r.id === activeId);
        if (target) onSelect(target);
    };

    const pointerActivate = (id: string, event: React.PointerEvent) => {
        const { x, y } = pointer.current;
        if (event.clientX === x && event.clientY === y) return;
        pointer.current = { x: event.clientX, y: event.clientY };
        if (id !== activeId) setPinned(id);
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            move(1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            move(-1);
        } else if (event.key === "Enter") {
            event.preventDefault();
            run();
        } else if (event.key === "Escape") {
            event.preventDefault();
            onDismiss?.();
        }
    };

    return { results, activeId, listRef, onKeyDown, pointerActivate, run };
}

type Props = {
    open: boolean;
    items: CommandItem[];
    query: string;
    onQueryChange: (q: string) => void;
    onSelect: (item: CommandItem) => void;
    onDismiss: () => void;
    placeholder?: string;
    emptyLabel?: string;
    label?: string;
    footer?: ReactNode;
    maxRows?: number;
};

function Surface({ items, query, onQueryChange, onSelect, onDismiss, placeholder, emptyLabel, label, footer, maxRows = 8 }: Omit<Props, "open">) {
    const uid = useId();
    const reduced = useReducedMotion();
    const { results, activeId, listRef, onKeyDown, pointerActivate, run } = useCommandPalette(items, query, onSelect, onDismiss);
    const count = results.length;
    const rows = count === 0 ? 3 : Math.min(maxRows, count);
    const height = PAD * 2 + rows * ROW + (rows - 1) * GAP;
    const spring = reduced ? { duration: 0 } : CELL;

    return (
        <div className="cmdk" role="dialog" aria-modal="true" aria-label={label}>
            <div className="cmdk-input-row">
                <Search size={18} aria-hidden="true" className="cmdk-input-icon" />
                <input
                    autoFocus
                    type="text"
                    role="combobox"
                    aria-label={label}
                    aria-expanded
                    aria-controls={`${uid}-list`}
                    aria-autocomplete="list"
                    aria-activedescendant={activeId ? `${uid}-${activeId}` : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    placeholder={placeholder}
                    onChange={(e) => onQueryChange(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="cmdk-input"
                />
                <kbd className="cmdk-kbd">Esc</kbd>
            </div>
            <div className="cmdk-body" style={{ height }}>
                <ul
                    ref={listRef}
                    id={`${uid}-list`}
                    role="listbox"
                    aria-label={label}
                    onMouseDown={(e) => e.preventDefault()}
                    className="cmdk-list"
                >
                    {results.map((item) => {
                        const active = item.id === activeId;
                        return (
                            <motion.li
                                key={item.id}
                                id={`${uid}-${item.id}`}
                                role="option"
                                aria-selected={active}
                                layout={reduced ? false : "position"}
                                transition={spring}
                                onPointerMove={(e) => pointerActivate(item.id, e)}
                                onClick={() => run(item)}
                                className="cmdk-item"
                            >
                                <motion.span
                                    aria-hidden
                                    initial={false}
                                    animate={{ opacity: active ? 1 : 0 }}
                                    transition={reduced ? { duration: 0 } : CROSSFADE}
                                    className="cmdk-item-bg"
                                />
                                <span className="cmdk-item-inner">
                                    {item.icon && <span className="cmdk-item-icon">{item.icon}</span>}
                                    <span className="cmdk-item-label">{item.label}</span>
                                    {item.hint && <span className="cmdk-item-hint">{item.hint}</span>}
                                </span>
                            </motion.li>
                        );
                    })}
                </ul>
                {count === 0 && (
                    <motion.p
                        initial={reduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={reduced ? { duration: 0 } : CROSSFADE}
                        className="cmdk-empty"
                    >
                        {emptyLabel}
                    </motion.p>
                )}
            </div>
            {footer && <div className="cmdk-footer">{footer}</div>}
        </div>
    );
}

const LAYER_EASE = [0.23, 1, 0.32, 1] as const;
const LAYER_OUT = [0.4, 0, 1, 1] as const;
const PANEL = { type: "spring", stiffness: 420, damping: 36, mass: 0.9 } as const;

export default function CommandPalette({ open, ...rest }: Props) {
    const reduced = useReducedMotion();
    const leave = useRef(rest.onDismiss);
    useEffect(() => {
        leave.current = rest.onDismiss;
    });

    useEffect(() => {
        if (!open) return;
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            leave.current();
        };
        const root = document.documentElement;
        const overflow = root.style.overflow;
        const padding = root.style.paddingRight;
        const gutter = window.innerWidth - root.clientWidth;
        root.style.overflow = "hidden";
        if (gutter > 0) root.style.paddingRight = `${gutter}px`;
        document.addEventListener("keydown", onKeyDown, true);
        return () => {
            document.removeEventListener("keydown", onKeyDown, true);
            root.style.overflow = overflow;
            root.style.paddingRight = padding;
            previouslyFocused?.focus?.();
        };
    }, [open]);

    return createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    key="cmdk-layer"
                    className="cmdk-layer"
                    initial="closed"
                    animate="open"
                    exit="gone"
                    variants={{ closed: {}, open: {}, gone: {} }}
                    onPointerDown={(event) => {
                        if (event.target === event.currentTarget) leave.current();
                    }}
                >
                    <motion.div
                        aria-hidden
                        className="cmdk-backdrop"
                        variants={{
                            closed: { opacity: 0 },
                            open: { opacity: 1, transition: reduced ? { duration: 0 } : { duration: 0.2, ease: LAYER_EASE } },
                            gone: { opacity: 0, transition: reduced ? { duration: 0 } : { duration: 0.15, ease: LAYER_OUT } },
                        }}
                    />
                    <motion.div
                        className="cmdk-panel"
                        variants={{
                            closed: reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 },
                            open: {
                                opacity: 1,
                                scale: 1,
                                y: 0,
                                transition: reduced ? { duration: 0 } : { ...PANEL, opacity: { duration: 0.16, ease: LAYER_EASE } },
                            },
                            gone: reduced
                                ? { opacity: 0, transition: { duration: 0 } }
                                : { opacity: 0, scale: 0.98, y: 6, transition: { duration: 0.15, ease: LAYER_OUT } },
                        }}
                    >
                        <Surface {...rest} />
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
}
