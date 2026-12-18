import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import './header.css';

const navClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'active' : ''}`;

export default function Header() {
    const navigate = useNavigate();
    const location = useLocation();
    const isHome = location.pathname === '/';

    return (
        <header className="header">
            <div className="header-inner">
                <Link to="/" className="header-brand" aria-label="Go to homepage">
                    <span className="brand-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            <path d="M12 8v6" />
                            <path d="M9 12l3 3 3-3" />
                        </svg>
                    </span>
                    <span className="brand-text">PlantCare</span>
                </Link>

                <nav className="header-nav" aria-label="Main">
                    <NavLink to="/" end className={navClass}>
                        Home
                    </NavLink>
                    <NavLink to="/plants" className={navClass}>
                        Browse Plants
                    </NavLink>
                    <NavLink
                        to="/diagnosis"
                        className={({ isActive }) => `nav-link nav-primary ${isActive ? 'active' : ''}`}
                    >
                        Diagnose
                    </NavLink>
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
