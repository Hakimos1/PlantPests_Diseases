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
                        <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
                            {/* a leaf with a bite taken out of it */}
                            <mask id="leaf-bite">
                                <rect width="24" height="24" fill="white" />
                                <circle cx="7.4" cy="9.6" r="2.3" fill="black" />
                            </mask>
                            <path
                                mask="url(#leaf-bite)"
                                fill="currentColor"
                                d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16Z"
                            />
                            <path d="M5 19 14 10" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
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
                    <NavLink to="/pests" className={navClass}>
                        Pests &amp; Diseases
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
