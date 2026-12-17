import { Link } from "react-router-dom";

export function Logo({ light = false, to = "/app" }) {
  return (
    <Link className={`brand ${light ? "brand--light" : ""}`} to={to} aria-label="ScopeGuard home">
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M16 3.5 27 8v7.2c0 6.6-4.4 11.1-11 13.3C9.4 26.3 5 21.8 5 15.2V8l11-4.5Z" fill="currentColor" />
          <path d="m10.5 15.8 3.7 3.7 7.5-8" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="brand__word">ScopeGuard</span>
    </Link>
  );
}
