import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import SiteSearch from './SiteSearch';
import ThemeToggle from './ThemeToggle';
import './header.css';

const navClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'active' : ''}`;

// The green bar under the current page slides over when the page changes.
function withBar(label: ReactNode) {
    return ({ isActive }: { isActive: boolean }) => (
        <>
            {label}
            {isActive && (
                <motion.span
                    layoutId="nav-bar"
                    className="nav-bar"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                />
            )}
        </>
    );
}

export default function Header() {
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
                            <path d="M5 19 14 10" stroke="var(--color-surface)" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </span>
                    <span className="brand-text">PlantCare</span>
                </Link>

                <nav className="header-nav" aria-label="Main">
                    <SiteSearch />
                    <ThemeToggle />
                    <NavLink to="/" end className={({ isActive }) => `${navClass({ isActive })} nav-home`}>
                        {withBar('Home')}
                    </NavLink>
                    <NavLink to="/plants" className={navClass}>
                        {withBar(
                            <>
                                <span className="nav-label-long">Browse Plants</span>
                                <span className="nav-label-short">Plants</span>
                            </>,
                        )}
                    </NavLink>
                    <NavLink to="/pests" className={navClass}>
                        {withBar(
                            <>
                                <span className="nav-label-long">Pests &amp; Diseases</span>
                                <span className="nav-label-short">Pests</span>
                            </>,
                        )}
                    </NavLink>
                    <NavLink
                        to="/diagnosis"
                        className={({ isActive }) => `nav-link nav-primary ${isActive ? 'active' : ''}`}
                    >
                        Diagnose
                    </NavLink>
                </nav>

            </div>
        </header>
    );
}
