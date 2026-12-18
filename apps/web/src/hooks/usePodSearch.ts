import { useEffect, useState } from "react";
import { searchPods, type PodSearchResult, type PodType } from "../lib/podsApi";

type Params = { query: string; type: PodType | null; limit: number };
type Settled = { key: string; data: PodSearchResult | null; error: string | null };

// Searches pests and diseases. While a new search runs, the last result stays
// visible, so the list doesn't flash empty on every keystroke.
export function usePodSearch({ query, type, limit }: Params) {
    const key = JSON.stringify([query.trim(), type, limit]);
    const [settled, setSettled] = useState<Settled>({ key: "", data: null, error: null });

    useEffect(() => {
        const controller = new AbortController();
        searchPods({ query: query.trim(), type, limit }, controller.signal)
            .then((data) => setSettled({ key, data, error: null }))
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.error(err);
                setSettled((prev) => ({
                    key,
                    data: prev.data,
                    error: "Couldn't load pests and diseases right now. Please try again.",
                }));
            });
        return () => controller.abort();
    }, [key, query, type, limit]);

    return {
        data: settled.data,
        error: settled.key === key ? settled.error : null,
        loading: settled.key !== key,
    };
}
