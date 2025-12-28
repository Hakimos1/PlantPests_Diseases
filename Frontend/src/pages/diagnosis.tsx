import { useState, useEffect } from "react";
import DiagnosisForm from "../components/diagnosis/diagnosisform";
import DiagnosisPreview from "../components/diagnosis/diagnosispreview";
import type { DiagnosisState } from "../types/diagnosis";
import type {DiagnoseOut} from "../lib/diagnoseApi.ts";

export default function Diagnosis() {
    const [result,setResult] = useState<DiagnoseOut |null>(null);
    const [state, setState] = useState<DiagnosisState>({
        plantId: null,
        plant_label:"",
        symptomsText: "",
        location:null,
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
        <main className="min-h-screen px-6 py-10">
            <div className="mx-auto max-w-6xl">
                <h1 className="text-2xl font-semibold">Diagnosis</h1>
                <p className="mt-1 text-sm text-slate-600">
                    MVP UI: input on the left, live preview on the right.
                </p>

                <div className="mt-8 grid gap-6 lg:grid-cols-2">
                    <DiagnosisForm value={state} onChange={setState} onResult={setResult}/>
                    <DiagnosisPreview value={state} result={result} />
                </div>
            </div>
        </main>
    );
}