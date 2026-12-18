import { Link } from "react-router-dom";
import PlantSearch from "../components/PlantSearch";
import "./homepage.css";

type HomePageProps = {
    title: string;
};

export default function HomePage({ title }: HomePageProps) {
    return (
        <main className="home">
            <section className="hero">
                <div className="hero-content">
                    <h1 className="hero-title">{title}</h1>

                    <p className="hero-subtitle">
                        Find out which pests and diseases attack your plants, or describe what you see on a
                        sick plant and get the most likely causes with ways to treat them.
                    </p>

                    <PlantSearch />

                    <div className="hero-actions">
                        <Link to="/diagnosis" className="btn-primary btn-lg">
                            Start Diagnosis
                        </Link>
                        <Link to="/plants" className="btn-secondary btn-lg">
                            Browse Plants
                        </Link>
                    </div>

                    <p className="hero-source">
                        Pest and disease data from the{" "}
                        <a href="https://gd.eppo.int" target="_blank" rel="noreferrer">
                            EPPO Global Database
                        </a>
                    </p>
                </div>
            </section>
        </main>
    );
}
