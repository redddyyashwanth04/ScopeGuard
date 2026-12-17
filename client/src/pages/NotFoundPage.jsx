import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo.jsx";

export function NotFoundPage() {
  return (
    <div className="standalone-message">
      <Logo />
      <span className="eyebrow">404 · Off the ledger</span>
      <h1>This page isn’t part of the agreement.</h1>
      <p>The link may be outdated, or the page may have moved.</p>
      <Link className="button button--primary" to="/app">
        <ArrowLeft size={17} />
        Back to workspace
      </Link>
    </div>
  );
}
