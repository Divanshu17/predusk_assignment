import React from 'react';
import { NavLink } from 'react-router-dom';

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

  .navbar {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgba(250, 249, 247, 0.88);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1.5px solid #e8e3dc;
    font-family: 'DM Sans', sans-serif;
  }

  .navbar-inner {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 2rem;
    height: 56px;
    display: flex;
    align-items: center;
    gap: 2rem;
  }

  /* ── Brand ── */
  .navbar-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    text-decoration: none;
    flex-shrink: 0;
  }

  .brand-mark {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: #d97706;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(217, 119, 6, 0.3);
  }

  .brand-mark svg {
    display: block;
  }

  .brand-name {
    font-size: 11px;
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    color: #1c1917;
    letter-spacing: -0.5px;
  }

  /* ── Divider ── */
  .navbar-divider {
    width: 1px;
    height: 20px;
    background: #e8e3dc;
    flex-shrink: 0;
  }

  /* ── Nav links ── */
  .navbar-links {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: 1;
  }

  .nav-link {
    font-size: 11.5px;
    font-weight: 600;
    color: #78716c;
    text-decoration: none;
    padding: 5px 11px;
    border-radius: 7px;
    border: 1.5px solid transparent;
    transition: all 0.14s ease;
    letter-spacing: -0.1px;
  }

  .nav-link:hover {
    color: #1c1917;
    background: #ffffff;
    border-color: #e8e3dc;
  }

  .nav-link.active {
    color: #d97706;
    background: #fffbf5;
    border-color: #e8e3dc;
  }

  /* ── Right side ── */
  .navbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-left: auto;
    flex-shrink: 0;
  }

  .status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
    flex-shrink: 0;
  }

  .status-label {
    font-size: 11px;
    font-weight: 500;
    color: #a8a29e;
    letter-spacing: 0;
  }

  .version-tag {
    font-size: 11.5px;
    font-weight: 700;
    color: #78716c;
    background: #f5f0eb;
    border: 1.5px solid #e8e3dc;
    border-radius: 6px;
    padding: 3px 8px;
    letter-spacing: 0.04em;
  }
`;

const Navbar: React.FC = () => {
  return (
    <>
      <style>{css}</style>
      <nav className="navbar">
        <div className="navbar-inner">

          {/* Brand */}
          <NavLink to="/" className="navbar-brand">
            <div className="brand-mark">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="2" y="1" width="9" height="12" rx="1.5" fill="white" fillOpacity="0.3"/>
                <rect x="2" y="1" width="9" height="12" rx="1.5" stroke="white" strokeWidth="1.2"/>
                <path d="M5 5h5M5 7.5h5M5 10h3" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
                <rect x="9" y="8" width="5" height="6" rx="1" fill="white" fillOpacity="0.9"/>
                <path d="M10.5 10.5l1 1 2-1.5" stroke="#d97706" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="brand-name">DocFlow</span>
          </NavLink>

          <div className="navbar-divider" />

          {/* Nav links */}
          <div className="navbar-links">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/upload"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Upload
            </NavLink>
          </div>

          {/* Right */}
          <div className="navbar-right">
            <div className="status-dot" title="All systems operational" />
            <span className="status-label">Operational</span>
            <div className="navbar-divider" />
            <span className="version-tag">v1.0</span>
          </div>

        </div>
      </nav>
    </>
  );
};

export default Navbar;