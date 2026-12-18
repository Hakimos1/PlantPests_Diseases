import { useNavigate } from 'react-router-dom';
import "./homepage.css"

type HomePageProps = {
    title: string;
};

export default function HomePage({ title }: HomePageProps) {
    const navigate = useNavigate();

    return (
        <main className="home">
            <div className="decorations" aria-hidden="true">
                <div className="deco-blob deco-1"></div>
                <div className="deco-blob deco-2"></div>
                <div className="deco-blob deco-3"></div>
            </div>

            <section className="hero">
                <div className="hero-content">
                    <div className="trust-badge">
                        <span className="badge-text">Trusted by gardeners everywhere</span>
                    </div>

                    <h1 className="hero-title">{title}</h1>

                    <p className="hero-subtitle">
                        Your friendly plant health companion. Identify what's troubling your
                        plants and get gentle, expert guidance to help them thrive again.
                    </p>

                    <div className="hero-actions">
                        <button
                            className="btn-primary btn-lg"
                            onClick={() => navigate("/diagnosis")}
                        >
                            Start Diagnosis
                        </button>
                        <button
                            className="btn-secondary btn-lg"
                            onClick={() => navigate("/plants")}
                        >
                            Browse Plants
                        </button>
                    </div>

                    <div className="feature-cards">
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>
                            </div>
                            <div className="feature-content">
                                <h3>Accurate Matches</h3>
                                <p>Clear explanations of why each diagnosis fits your plant's symptoms</p>
                            </div>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                            </div>
                            <div className="feature-content">
                                <h3>Gentle Guidance</h3>
                                <p>Step-by-step care tips using natural, easy-to-follow methods</p>
                            </div>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
                            </div>
                            <div className="feature-content">
                                <h3>Plant Library</h3>
                                <p>Browse our growing collection of plants and their common issues</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}