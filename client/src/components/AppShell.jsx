import { useState } from "react";
import { FolderKanban, LogOut, Menu, Plus, X } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { Logo } from "./Logo.jsx";

function initials(name = "User") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const navClass = ({ isActive }) => `side-nav__link ${isActive ? "is-active" : ""}`;

  return (
    <div className="app-shell">
      <header className="mobile-bar">
        <Logo />
        <button
          className="icon-button"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((value) => !value)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      <aside className={`sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="sidebar__top">
          <Logo light />
          <p className="sidebar__tagline">Scope changes, settled.</p>
        </div>

        <nav className="side-nav" aria-label="Workspace">
          <NavLink className={navClass} to="/app" end onClick={() => setMenuOpen(false)}>
            <FolderKanban size={18} />
            Projects
          </NavLink>
          <NavLink
            className={navClass}
            to="/app/projects/new"
            onClick={() => setMenuOpen(false)}
          >
            <Plus size={18} />
            New agreement
          </NavLink>
        </nav>

        <div className="sidebar__note">
          <span className="sidebar__note-mark">01</span>
          <p>Only approved changes should move the baseline.</p>
        </div>

        <div className="sidebar__user">
          <span className="avatar">{initials(user?.name)}</span>
          <span className="sidebar__user-copy">
            <strong>{user?.name}</strong>
            <small>{user?.email}</small>
          </span>
          <button className="icon-button icon-button--dark" type="button" onClick={handleLogout} aria-label="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="sidebar-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
