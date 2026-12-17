import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CircleDollarSign,
  Clock3,
  FolderKanban,
  Plus,
  ReceiptIndianRupee
} from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { ErrorPanel } from "../components/ErrorPanel.jsx";
import { StatusPill } from "../components/StatusPill.jsx";
import { formatDate, formatDuration, formatMoney } from "../lib/format.js";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function DashboardSkeleton() {
  return (
    <div className="card-grid" aria-label="Loading projects">
      {[1, 2, 3].map((item) => (
        <div className="project-card project-card--skeleton" key={item}>
          <span className="skeleton skeleton--short" />
          <span className="skeleton skeleton--title" />
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--block" />
        </div>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data: projects, isLoading, error, refetch } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await api.projects.list()).projects
  });

  const list = projects || [];
  const activeCount = list.filter((project) => project.status === "active").length;
  const approvedValue = list.reduce(
    (total, project) => total + project.summary.approved.feePaise,
    0
  );
  const pendingValue = list.reduce(
    (total, project) => total + project.summary.pending.feePaise,
    0
  );
  const pendingCount = list.reduce((total, project) => total + project.pendingCount, 0);
  const firstName = user?.name?.split(/\s+/)[0] || "there";

  return (
    <div className="page-shell">
      <header className="page-heading page-heading--dashboard">
        <div>
          <span className="eyebrow">
            {greeting()}, {firstName}
          </span>
          <h1>Your agreements, at a glance.</h1>
          <p>Know what was agreed, what is waiting and what has actually been approved.</p>
        </div>
        <Link className="button button--primary" to="/app/projects/new">
          <Plus size={17} />
          New agreement
        </Link>
      </header>

      <section className="overview-strip" aria-label="Workspace overview">
        <article>
          <span className="overview-strip__icon overview-strip__icon--green">
            <FolderKanban size={19} />
          </span>
          <div>
            <small>Active agreements</small>
            <strong>{activeCount}</strong>
          </div>
        </article>
        <article>
          <span className="overview-strip__icon overview-strip__icon--mint">
            <CircleDollarSign size={19} />
          </span>
          <div>
            <small>Approved additions</small>
            <strong>{formatMoney(approvedValue)}</strong>
          </div>
        </article>
        <article>
          <span className="overview-strip__icon overview-strip__icon--amber">
            <Clock3 size={19} />
          </span>
          <div>
            <small>Pending · {pendingCount} {pendingCount === 1 ? "request" : "requests"}</small>
            <strong>{formatMoney(pendingValue)}</strong>
          </div>
        </article>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Project ledger</span>
            <h2>Agreements</h2>
          </div>
          {!isLoading && !error && (
            <span className="section-heading__count">
              {list.length} {list.length === 1 ? "project" : "projects"}
            </span>
          )}
        </div>

        {isLoading && <DashboardSkeleton />}

        {error && (
          <ErrorPanel
            title="Your projects are out of reach"
            message={error.message}
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !error && list.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__art">
              <ReceiptIndianRupee size={30} />
            </span>
            <span className="eyebrow">A clean slate</span>
            <h2>Start with what you both agreed to.</h2>
            <p>
              Create an agreement with its original hours and fee. You’ll be able to share it and record changes in the next step.
            </p>
            <Link className="button button--primary" to="/app/projects/new">
              <Plus size={17} />
              Create first agreement
            </Link>
          </div>
        )}

        {!isLoading && !error && list.length > 0 && (
          <div className="card-grid">
            {list.map((project, index) => (
              <Link
                className="project-card"
                key={project.id}
                to={`/app/projects/${project.id}`}
                style={{ "--card-order": index }}
              >
                <div className="project-card__top">
                  <span className="project-card__index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <StatusPill status={project.status} />
                </div>
                <div className="project-card__copy">
                  <span className="project-card__client">{project.clientName}</span>
                  <h3>{project.title}</h3>
                  <p>{project.scopeSummary}</p>
                </div>
                <div className="project-card__sum">
                  <div>
                    <small>Revised fee</small>
                    <strong>{formatMoney(project.summary.revised.feePaise)}</strong>
                  </div>
                  <div>
                    <small>Estimated time</small>
                    <strong>{formatDuration(project.summary.revised.minutes)}</strong>
                  </div>
                </div>
                <div className="project-card__foot">
                  <span>
                    {project.pendingCount > 0 ? (
                      <span className="waiting-dot">
                        {project.pendingCount} awaiting decision
                      </span>
                    ) : (
                      `Updated ${formatDate(project.updatedAt)}`
                    )}
                  </span>
                  <ArrowUpRight size={18} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
