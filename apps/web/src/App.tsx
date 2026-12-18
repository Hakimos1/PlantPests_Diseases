import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "./components/header";
import HomePage from "./pages/homepage";
import Diagnosis from "./pages/diagnosis";
import BrowsePlants from "./pages/plants";


export default function App() {
    return (
        <BrowserRouter>
            <Header />
            <Routes>
                <Route path="/" element={<HomePage title={"Plant Pests & Diseases"} />} />
                <Route path="/diagnosis" element={<Diagnosis />} />
                <Route path="plants" element={<BrowsePlants />} />
            </Routes>
        </BrowserRouter>
    );
}
