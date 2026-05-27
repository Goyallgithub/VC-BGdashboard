"use client";

import React, { useMemo, useState, useEffect } from "react";
import Flashcard from "./Flashcard";

const KANBAN_COLUMNS = [
  {
    id: "Pipeline",
    title: "Pipeline",
    description: "New opportunities",
    color: "var(--status-pipeline)",
  },
  {
    id: "Call Done",
    title: "Call Done",
    description: "Founder call complete",
    color: "var(--status-call)",
  },
  {
    id: "Working",
    title: "Working",
    description: "Active diligence",
    color: "var(--status-working)",
  },
  {
    id: "Tracking",
    title: "Tracking",
    description: "Watchlist",
    color: "var(--status-tracking)",
  },
  {
    id: "Passed",
    title: "Passed",
    description: "No longer active",
    color: "var(--status-passed)",
  },
];

const NAV_ITEMS = ["Board", "Portfolio", "Agentic Actions", "Settings"];

function formatList(items, fallback = "Not tagged") {
  return Array.isArray(items) && items.length > 0 ? items.join(", ") : fallback;
}

function initialsForDeal(deal) {
  const sourced = deal.metadata?.sourcedBy;
  if (typeof sourced === "object" && sourced?.initials) return sourced.initials;
  if (typeof sourced === "string" && sourced.length > 0) return sourced.slice(0, 2).toUpperCase();
  return deal.name?.slice(0, 2).toUpperCase() || "VC";
}

function getFitScore(deal) {
  const score = Number(deal.aiAnalysis?.fitScore);
  return Number.isFinite(score) ? score.toFixed(1) : "N/A";
}

function DealCard({ deal, onOpen, onDragStart }) {
  const score = getFitScore(deal);
  const hasScore = score !== "N/A";

  return (
    <article
      className="deal-card"
      draggable
      onDragStart={(event) => onDragStart(event, deal._id)}
      onClick={() => onOpen(deal)}
    >
      <div className="deal-card__top">
        <div className="company-mark">{deal.name?.charAt(0) || "C"}</div>
        <div className="deal-card__identity">
          <h3>{deal.name}</h3>
          <p>{deal.domain || "No domain captured"}</p>
        </div>
        <div className={hasScore ? "score-pill score-pill--good" : "score-pill"}>{score}</div>
      </div>

      <div className="deal-card__meta">
        <span>{deal.metrics?.stage || "Stage TBD"}</span>
        <span>{deal.metrics?.arr || "ARR TBD"}</span>
      </div>

      <p className="deal-card__sector">{formatList(deal.sector, "Sector not extracted")}</p>

      <div className="deal-card__footer">
        <div className="avatar-chip">{initialsForDeal(deal)}</div>
        <div className="deal-tags">
          {(deal.metadata?.relevantCompanies || []).slice(0, 2).map((company) => (
            <span key={company}>{company}</span>
          ))}
          {(!deal.metadata?.relevantCompanies || deal.metadata.relevantCompanies.length === 0) && (
            <span>No comps yet</span>
          )}
        </div>
      </div>
    </article>
  );
}

function MetricCard({ label, value, tone = "default" }) {
  return (
    <div className={`metric-card metric-card--${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function EmptyPanel({ title, text }) {
  return (
    <div className="empty-panel">
      <span className="empty-panel__mark">+</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export default function DashboardTabs({ deals: initialDeals }) {
  const [deals, setDeals] = useState(initialDeals || []);
  const [activeTab, setActiveTab] = useState("Board");
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [query, setQuery] = useState("");
  const [draggingDealId, setDraggingDealId] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "dark");
  }, []);

  const filteredDeals = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return deals;

    return deals.filter((deal) => {
      const fields = [
        deal.name,
        deal.domain,
        deal.status,
        ...(deal.sector || []),
        ...(deal.metadata?.relevantCompanies || []),
      ];
      return fields.some((field) => String(field || "").toLowerCase().includes(normalized));
    });
  }, [deals, query]);

  const stats = useMemo(() => {
    const active = deals.filter((deal) => ["Pipeline", "Call Done", "Working"].includes(deal.status)).length;
    const tracked = deals.filter((deal) => deal.status === "Tracking").length;
    const portfolio = deals.filter((deal) => deal.status === "Portfolio").length;
    const scored = deals
      .map((deal) => Number(deal.aiAnalysis?.fitScore))
      .filter((score) => Number.isFinite(score));
    const averageScore = scored.length
      ? (scored.reduce((sum, score) => sum + score, 0) / scored.length).toFixed(1)
      : "N/A";

    return { active, tracked, portfolio, averageScore };
  }, [deals]);

  const handleUpdateDeal = (updatedDeal) => {
    setDeals((currentDeals) => currentDeals.map((deal) => (deal._id === updatedDeal._id ? updatedDeal : deal)));
    setSelectedDeal((currentDeal) => (currentDeal?._id === updatedDeal._id ? updatedDeal : currentDeal));
  };

  const handleDragStart = (event, dealId) => {
    event.dataTransfer.setData("dealId", dealId);
    setDraggingDealId(dealId);
  };

  const handleDrop = async (event, newStatus) => {
    event.preventDefault();
    const dealId = event.dataTransfer.getData("dealId");
    setDraggingDealId(null);
    if (!dealId) return;

    const dealToUpdate = deals.find((deal) => deal._id === dealId);
    if (!dealToUpdate || dealToUpdate.status === newStatus) return;

    const oldStatus = dealToUpdate.status;

    setDeals((currentDeals) =>
      currentDeals.map((deal) => (deal._id === dealId ? { ...deal, status: newStatus } : deal)),
    );
    setSelectedDeal((currentDeal) => (currentDeal?._id === dealId ? { ...currentDeal, status: newStatus } : currentDeal));

    try {
      const response = await fetch(`/api/companies/${dealId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) throw new Error("Failed to update status");
    } catch (error) {
      console.error(error);
      setDeals((currentDeals) =>
        currentDeals.map((deal) => (deal._id === dealId ? { ...deal, status: oldStatus } : deal)),
      );
      setSelectedDeal((currentDeal) => (currentDeal?._id === dealId ? { ...currentDeal, status: oldStatus } : currentDeal));
    }
  };

  const renderBoard = () => (
    <section className="workspace-panel">
      <div className="analytics-strip">
        <MetricCard label="Total Pipeline" value={deals.length} />
        <MetricCard label="Active Deals" value={stats.active} tone="green" />
        <MetricCard label="Avg. AI Score" value={stats.averageScore} tone="blue" />
        <MetricCard label="Tracking" value={stats.tracked} />
        <MetricCard label="Portfolio" value={stats.portfolio} tone="purple" />
      </div>

      <div className="board-grid">
        {KANBAN_COLUMNS.map((column) => {
          const columnDeals = filteredDeals.filter((deal) => deal.status === column.id);

          return (
            <section
              className={`board-column ${draggingDealId ? "board-column--active" : ""}`}
              key={column.id}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, column.id)}
            >
              <header className="board-column__header">
                <div>
                  <div className="board-column__title-row">
                    <span className="status-dot" style={{ background: column.color }} />
                    <h2>{column.title}</h2>
                  </div>
                  <p>{column.description}</p>
                </div>
                <span className="count-pill">{columnDeals.length}</span>
              </header>

              <div className="board-column__cards">
                {columnDeals.map((deal) => (
                  <DealCard
                    deal={deal}
                    key={deal._id}
                    onOpen={setSelectedDeal}
                    onDragStart={handleDragStart}
                  />
                ))}
                {columnDeals.length === 0 && <div className="column-empty">Drop deals here</div>}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );

  const renderPortfolio = () => {
    const portfolioDeals = deals.filter((deal) => deal.status === "Portfolio");

    return (
      <section className="workspace-panel workspace-panel--scroll">
        <div className="section-heading">
          <span>Portfolio Intelligence</span>
          <h1>Companies you are actively backing</h1>
          <p>Track founder updates, latest notes, and AI-generated signals in one clean view.</p>
        </div>

        {portfolioDeals.length === 0 ? (
          <EmptyPanel
            title="No portfolio companies yet"
            text="Move a company to Portfolio from the board once it becomes an investment."
          />
        ) : (
          <div className="portfolio-grid">
            {portfolioDeals.map((deal) => (
              <button className="portfolio-card" key={deal._id} onClick={() => setSelectedDeal(deal)}>
                <div className="portfolio-card__header">
                  <div className="company-mark">{deal.name?.charAt(0) || "C"}</div>
                  <div>
                    <h3>{deal.name}</h3>
                    <p>{deal.domain}</p>
                  </div>
                </div>
                <div className="portfolio-card__metrics">
                  <MetricCard label="ARR" value={deal.metrics?.arr || "TBD"} />
                  <MetricCard label="Valuation" value={deal.metrics?.valuation || "TBD"} />
                </div>
                <p>{deal.aiResearch?.news || deal.notes?.at(-1) || "No recent update captured."}</p>
              </button>
            ))}
          </div>
        )}
      </section>
    );
  };

  const renderPlaceholder = (title, text) => (
    <section className="workspace-panel workspace-panel--scroll">
      <EmptyPanel title={title} text={text} />
    </section>
  );

  const renderContent = () => {
    if (activeTab === "Board") return renderBoard();
    if (activeTab === "Portfolio") return renderPortfolio();
    if (activeTab === "Agentic Actions") {
      return renderPlaceholder(
        "Agentic actions are ready for a richer log",
        "The backend is already writing extraction and scoring actions. This view can become the audit trail for every AI decision.",
      );
    }
    return renderPlaceholder(
      "Settings are not wired yet",
      "This is the right place for model choice, Gmail routing, partner permissions, and data-room controls.",
    );
  };

  return (
    <div className="deal-os">
      <main className="deal-workspace">
        <header className="top-command">
        <div className="brand-lockup">
          <div className="brand-mark">IE</div>
          <div>
            <strong>InfoEdge</strong>
            <span>Deal OS</span>
          </div>
        </div>

        <nav className="side-nav">
          {NAV_ITEMS.map((item) => (
            <button
              className={activeTab === item ? "side-nav__item side-nav__item--active" : "side-nav__item"}
              key={item}
              onClick={() => setActiveTab(item)}
            >
              <span>{item.slice(0, 1)}</span>
              {item}
            </button>
          ))}
        </nav>

          <div className="command-search">
            <span>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Company, sector, status, competitor..."
            />
          </div>

          <div className="user-chip">
            <span>BG</span>
            <div>
              <strong>Bhavya</strong>
              <small>Partner view</small>
            </div>
          </div>
        </header>

        {renderContent()}
      </main>

      {selectedDeal && (
        <Flashcard
          deal={selectedDeal}
          onClose={() => setSelectedDeal(null)}
          onUpdate={handleUpdateDeal}
        />
      )}
    </div>
  );
}
