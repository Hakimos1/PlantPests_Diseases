import { useNavigate, useLocation } from 'react-router-dom';
import './header.css';

export default function Header() {
    const navigate = useNavigate();
    const location = useLocation();
    const isHome = location.pathname === '/';

    return (
        <header className="header">
            <div className="header-inner">
                <button
                    className="header-brand"
                    onClick={() => navigate('/')}
                    aria-label="Go to homepage"
                >
                    <span className="brand-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            <path d="M12 8v6" />
                            <path d="M9 12l3 3 3-3" />
                        </svg>
                    </span>
                    <span className="brand-text">PlantCare</span>
                </button>

                <nav className="header-nav">
                    <button
                        className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
                        onClick={() => navigate('/')}
                    >
                        Home
                    </button>
                    <button
                        className={`nav-link ${location.pathname === '/plants' ? 'active' : ''}`}
                        onClick={() => navigate('/plants')}
                    >
                        Browse Plants
                    </button>
                    <button
                        className={`nav-link nav-primary ${location.pathname === '/diagnosis' ? 'active' : ''}`}
                        onClick={() => navigate('/diagnosis')}
                    >
                        Diagnose
                    </button>
                </nav>

                {!isHome && (
                    <button
                        className="header-back"
                        onClick={() => navigate(-1)}
                        aria-label="Go back"
                    >
                        Back
                    </button>
                )}
            </div>
        </header>
    );
}
