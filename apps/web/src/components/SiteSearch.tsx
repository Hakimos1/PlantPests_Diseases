import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bug, House, Leaf, Microscope, Search, Sprout, Stethoscope } from "lucide-react";
import CommandPalette, { type CommandItem } from "./ui/CommandPalette";
import { usePlants } from "../hooks/usePlants";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { searchPods, type Pod } from "../lib/podsApi";
import { plantImageSrc } from "../lib/plantImage";
import "./SiteSearch.css";

const PAGES: (CommandItem & { to: string })[] = [
    { id: "page-home", label: "Home", hint: "Page", to: "/", icon: <House size={16} /> },
    { id: "page-plants", label: "Browse plants", hint: "Page", to: "/plants", keywords: "crops", icon: <Sprout size={16} /> },
    { id: "page-pests", label: "Pests & diseases", hint: "Page", to: "/pests", icon: <Bug size={16} /> },
    { id: "page-diagnose", label: "Diagnose a plant", hint: "Page", to: "/diagnosis", keywords: "check a sick plant", icon: <Stethoscope size={16} /> },
];

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** Search button in the header; Ctrl+K (⌘K on Mac) opens it from anywhere. */
export default function SiteSearch() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [pods, setPods] = useState<Pod[]>([]);
    const debounced = useDebouncedValue(query.trim(), 200);
    const { plants } = usePlants();
    const navigate = useNavigate();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setOpen((o) => !o);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    // Pests and diseases come from the server, which also matches German and scientific names.
    useEffect(() => {
        if (!open || debounced.length < 2) return;
        const controller = new AbortController();
        searchPods({ query: debounced, type: null, limit: 6 }, controller.signal)
            .then((res) => setPods(res.items))
            .catch((err) => {
                if (!controller.signal.aborted) console.error(err);
            });
        return () => controller.abort();
    }, [open, debounced]);

    const items = useMemo<CommandItem[]>(() => {
        const plantItems: CommandItem[] = plants.map((p) => ({
            id: `plant-${p.plant_id}`,
            label: p.common_name,
            hint: "Plant",
            keywords: p.scientific_name ?? undefined,
            icon: <img src={plantImageSrc(p)} alt="" loading="lazy" />,
        }));
        const podItems: CommandItem[] =
            debounced.length < 2
                ? []
                : pods.map((pod) => ({
                      id: `pod-${pod.pest_disease_id}`,
                      label: pod.name,
                      hint: pod.type === "pest" ? "Pest" : "Disease",
                      icon: pod.type === "pest" ? <Bug size={16} /> : <Microscope size={16} />,
                      always: true,
                  }));
        return [...PAGES, ...plantItems, ...podItems];
    }, [plants, pods, debounced]);

    function close() {
        setOpen(false);
        setQuery("");
        setPods([]);
    }

    function select(item: CommandItem) {
        const page = PAGES.find((p) => p.id === item.id);
        if (page) navigate(page.to);
        else if (item.id.startsWith("plant-")) navigate(`/plants?plant=${item.id.slice(6)}`);
        else {
            const pod = pods.find((p) => `pod-${p.pest_disease_id}` === item.id);
            if (pod) navigate(`/pests?q=${encodeURIComponent(pod.scientific_name || pod.name)}`);
        }
        close();
    }

    return (
        <>
            <button type="button" className="site-search-btn" onClick={() => setOpen(true)} aria-label="Search plants, pests and diseases">
                <Search size={17} aria-hidden="true" />
                <span className="site-search-text">Search</span>
                <kbd className="site-search-kbd">{isMac ? "⌘K" : "Ctrl K"}</kbd>
            </button>
            <CommandPalette
                open={open}
                items={items}
                query={query}
                onQueryChange={setQuery}
                onSelect={select}
                onDismiss={close}
                label="Search plants, pests and diseases"
                placeholder="Search plants, pests, diseases…"
                emptyLabel={debounced.length < 2 ? "Type a little more…" : `Nothing found for “${query.trim()}”`}
                footer={
                    <>
                        <span><kbd>↑</kbd><kbd>↓</kbd>move</span>
                        <span><kbd>Enter</kbd>open</span>
                        <span className="site-search-footer-note"><Leaf size={13} aria-hidden="true" /> Also finds scientific and German names</span>
                    </>
                }
            />
        </>
    );
}
