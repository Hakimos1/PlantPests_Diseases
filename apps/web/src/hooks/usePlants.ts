import { useEffect, useState } from "react";
import { searchPlants, type Plant } from "../lib/plantsApi";

// The plant list is small and rarely changes, so every page shares one request.
let cache: Promise<Plant[]> | null = null;

function loadPlants(): Promise<Plant[]> {
    if (!cache) {
        cache = searchPlants("", 500).catch((err) => {
            cache = null; // allow a retry on the next mount
            throw err;
        });
    }
    return cache;
}

type State = { plants: Plant[]; loading: boolean; error: string | null };

export function usePlants(): State {
    const [state, setState] = useState<State>({ plants: [], loading: true, error: null });

    useEffect(() => {
        let active = true;
        loadPlants()
            .then((plants) => {
                if (active) setState({ plants, loading: false, error: null });
            })
            .catch((err) => {
                console.error(err);
                if (active) {
                    setState({ plants: [], loading: false, error: "Couldn't load plants right now. Please try again." });
                }
            });
        return () => {
            active = false;
        };
    }, []);

    return state;
}
