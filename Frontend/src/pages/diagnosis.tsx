import { useState, useEffect } from "react";
import DiagnosisForm from "../components/diagnosis/diagnosisform";
import DiagnosisPreview from "../components/diagnosis/diagnosispreview";
import type { DiagnosisState } from "../types/diagnosis";
import type { DiagnoseOut } from "../lib/diagnoseApi.ts";
import "./diagnosis.css";

export default function Diagnosis() {
    const [result, setResult] = useState<DiagnoseOut | null>(null);
    const [state, setState] = useState<DiagnosisState>({
        plantId: null,
        plant_label: "",
        symptomsText: "",
        location: null,
        appearance: null,
        color: null,
        issueType: null,
    });

    useEffect(() => {
        setResult(null);
    }, [
        state.plantId,
        state.symptomsText,
        state.location,
        state.appearance,
        state.color,
        state.issueType,
    ]);

    return (
        <main className="diagnosis-page">
            <div className="diagnosis-decorations" aria-hidden="true">
                <div className="diagnosis-blob diagnosis-blob-1"></div>
                <div className="diagnosis-blob diagnosis-blob-2"></div>
            </div>

            <div className="diagnosis-container">
                <header className="diagnosis-header">
                    <div className="header-badge">
                        <span>Plant Health Check</span>
                    </div>
                    <h1>What's troubling your plant?</h1>
                    <p className="header-subtitle">
                        Tell us what you're seeing, and we'll help you figure out what's going on.
                        Don't worry — we'll explain everything step by step.
                    </p>
                </header>

                <div className="diagnosis-grid">
                    <DiagnosisForm value={state} onChange={setState} onResult={setResult} />
                    <DiagnosisPreview value={state} result={result} />
                </div>

                <footer className="diagnosis-tips">
                    <p>
                        <strong>Tip:</strong> The more details you share about what you're seeing,
                        the better we can match your plant's symptoms to potential causes.
                    </p>
                </footer>
            </div>
        </main>
    );
}