import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "./components/header";
import HomePage from "./pages/homepage";

// The other pages load on first visit, so the start page ships less JavaScript.
const Diagnosis = lazy(() => import("./pages/diagnosis"));
const BrowsePlants = lazy(() => import("./pages/plants"));

export default function App() {
    return (
        <BrowserRouter>
            <Header />
            <Suspense fallback={<div className="page-loading" role="status">Loading…</div>}>
                <Routes>
                    <Route path="/" element={<HomePage title={"Plant Pests & Diseases"} />} />
                    <Route path="/diagnosis" element={<Diagnosis />} />
                    <Route path="/plants" element={<BrowsePlants />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}
