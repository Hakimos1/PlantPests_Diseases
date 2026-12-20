import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import DiagnosisForm from "../components/diagnosis/diagnosisform";
import DiagnosisPreview from "../components/diagnosis/diagnosispreview";
import type { DiagnosisState } from "../types/diagnosis";
import type { DiagnoseOut } from "../lib/diagnoseApi.ts";
import "./diagnosis.css";

export default function Diagnosis() {
    const [searchParams] = useSearchParams();
    const [result, setResult] = useState<DiagnoseOut | null>(null);
    const [state, setState] = useState<DiagnosisState>(() => {
        // "Check plant health" on the plants page links here with ?plant=<id>
        const linkedPlant = Number(searchParams.get("plant"));
        return {
            plantId: Number.isInteger(linkedPlant) && linkedPlant > 0 ? linkedPlant : null,
            plant_label: "",
            // the start page can hand over a first description with ?text=
            symptomsText: searchParams.get("text") ?? "",
            location: null,
            appearance: null,
            color: null,
            issueType: null,
        };
    });

    // A changed input makes the last result stale, so drop it right here
    // instead of in an effect that would render twice.
    function handleChange(next: DiagnosisState) {
        setState(next);
        setResult(null);
    }

    return (
        <main className="diagnosis-page">

            <div className="diagnosis-container">
                <header className="diagnosis-header">
                    <h1>What's troubling your plant?</h1>
                    <p className="header-subtitle">
                        Pick the plant, describe what you see on it, and get the pests and diseases that match best.
                    </p>
                </header>

                <div className="diagnosis-grid">
                    <DiagnosisForm value={state} onChange={handleChange} onResult={setResult} />
                    <DiagnosisPreview value={state} result={result} />
                </div>
            </div>
        </main>
    );
}