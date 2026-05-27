"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";

const PANELS = ["Overview", "Memo", "Documents", "Comms"];

function asArray(value) {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function latestNote(deal) {
  const notes = asArray(deal.notes);
  const last = notes.at(-1);
  if (!last) return "No partner notes captured yet.";
  return typeof last === "string" ? last : last.content || String(last);
}

function getScore(deal) {
  const score = Number(deal.aiAnalysis?.fitScore);
  return Number.isFinite(score) ? score.toFixed(1) : "N/A";
}

function DetailSection({ title, kicker, children, actions }) {
  return (
    <section className="detail-section">
      <header className="detail-section__header">
        <div>
          {kicker && <span>{kicker}</span>}
          <h2>{title}</h2>
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

function DataTile({ label, value, tone = "default" }) {
  return (
    <div className={`data-tile data-tile--${tone}`}>
      <span>{label}</span>
      <strong>{value || "TBD"}</strong>
    </div>
  );
}

function SignalList({ title, items, tone }) {
  const signals = asArray(items);

  return (
    <div className={`signal-card signal-card--${tone}`}>
      <h3>{title}</h3>
      {signals.length > 0 ? (
        <ul>
          {signals.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>No signals captured yet.</p>
      )}
    </div>
  );
}

function FounderRow({ founder }) {
  return (
    <div className="founder-row">
      <div className="avatar-chip avatar-chip--large">{founder.name?.charAt(0) || "F"}</div>
      <div>
        <strong>{founder.name || "Founder not extracted"}</strong>
        <span>{founder.role || "Role TBD"}</span>
      </div>
    </div>
  );
}

function DocumentRow({ document }) {
  return (
    <div className="document-row">
      <div className="document-row__icon">DOC</div>
      <div>
        <strong>{document.name || "Untitled document"}</strong>
        <span>{document.summary || "Processed by AI. Summary not available."}</span>
      </div>
    </div>
  );
}

function MessageRow({ message }) {
  return (
    <div className="message-row">
      <span>{message.source || "message"}</span>
      <p>{message.content || "No content"}</p>
    </div>
  );
}

function ChatMessage({ message }) {
  return (
    <div className={message.role === "user" ? "chat-message chat-message--user" : "chat-message"}>
      <span>{message.role === "user" ? "You" : "AI Copilot"}</span>
      <p>{message.content}</p>
    </div>
  );
}

export default function Flashcard({ deal, onClose, onUpdate }) {
  const [activePanel, setActivePanel] = useState("Overview");
  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState([
    {
      role: "assistant",
      content: `I am ready to answer questions about ${deal.name}. Ask about traction, risks, competition, memo highlights, or next diligence steps.`,
    },
  ]);
  const [isChatting, setIsChatting] = useState(false);
  const [chatError, setChatError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [liveData, setLiveData] = useState({
    news: deal.aiResearch?.news || "",
    competitors: deal.aiResearch?.competitors || "",
    marketSize: deal.aiAnalysis?.marketSize || "",
    sentiment: deal.aiAnalysis?.liveSentiment || "",
    redFlags: deal.aiAnalysis?.redFlags || [],
    greenFlags: deal.aiAnalysis?.greenFlags || [],
    comparables: deal.aiAnalysis?.comparables || [],
  });

  const founders = asArray(deal.founders);
  const documents = asArray(deal.documents);
  const messages = asArray(deal.recentMessages);
  const score = getScore(deal);

  const investmentReadiness = useMemo(() => {
    const numericScore = Number(score);
    if (!Number.isFinite(numericScore)) return "Needs review";
    if (numericScore >= 8.5) return "High conviction";
    if (numericScore >= 7) return "Promising";
    if (numericScore >= 5) return "Needs work";
    return "Low conviction";
  }, [score]);

  const handleRunDiligence = async () => {
    setIsSearching(true);
    try {
      const response = await fetch(`/api/companies/${deal._id}/research`, { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to run live diligence");
      }

      setLiveData({
        news: data.company.aiResearch?.news || "",
        competitors: data.company.aiResearch?.competitors || "",
        marketSize: data.company.aiAnalysis?.marketSize || "",
        sentiment: data.company.aiAnalysis?.liveSentiment || "",
        redFlags: data.company.aiAnalysis?.redFlags || [],
        greenFlags: data.company.aiAnalysis?.greenFlags || [],
        comparables: data.company.aiAnalysis?.comparables || [],
      });

      if (onUpdate) onUpdate(JSON.parse(JSON.stringify(data.company)));
    } catch (error) {
      console.error(error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendChat = async () => {
    const trimmedMessage = chatMessage.trim();
    if (!trimmedMessage || isChatting) return;

    const userMessage = { role: "user", content: trimmedMessage };
    const requestHistory = chatHistory.filter((message) => ["user", "assistant"].includes(message.role));

    setChatHistory((currentHistory) => [...currentHistory, userMessage]);
    setChatMessage("");
    setChatError("");
    setIsChatting(true);

    try {
      const response = await fetch(`/api/companies/${deal._id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmedMessage, history: requestHistory }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "AI copilot failed");
      }

      setChatHistory((currentHistory) => [
        ...currentHistory,
        { role: "assistant", content: data.reply || "I could not generate a useful answer." },
      ]);
    } catch (error) {
      console.error(error);
      setChatError(error.message);
      setChatHistory((currentHistory) => [
        ...currentHistory,
        {
          role: "assistant",
          content: "I could not reach the AI copilot. Check the server logs and OpenAI configuration.",
        },
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  const renderPanel = () => {
    if (activePanel === "Memo") {
      return (
        <DetailSection title="AI investment memo" kicker="Deep extraction">
          <div className="memo-reader">
            {deal.pitchDeckSummary ? (
              <ReactMarkdown>{deal.pitchDeckSummary}</ReactMarkdown>
            ) : (
              <p>No investment memo has been generated yet. Ingest a deck or run the ingestion workflow.</p>
            )}
          </div>
        </DetailSection>
      );
    }

    if (activePanel === "Documents") {
      return (
        <DetailSection title="Data room" kicker={`${documents.length} documents`}>
          <div className="document-list">
            {documents.length > 0 ? (
              documents.map((document, index) => <DocumentRow document={document} key={`${document.name}-${index}`} />)
            ) : (
              <div className="soft-empty">No documents have been attached to this deal yet.</div>
            )}
          </div>
        </DetailSection>
      );
    }

    if (activePanel === "Comms") {
      return (
        <DetailSection title="Raw communications" kicker={`${messages.length} messages`}>
          <div className="message-list">
            {messages.length > 0 ? (
              messages.map((message, index) => <MessageRow message={message} key={`${message.source}-${index}`} />)
            ) : (
              <div className="soft-empty">No emails, notes, or call summaries have been ingested yet.</div>
            )}
          </div>
        </DetailSection>
      );
    }

    return (
      <div className="overview-grid">
        <DetailSection title="Deal snapshot" kicker="Analytics">
          <div className="data-grid">
            <DataTile label="Stage" value={deal.metrics?.stage} />
            <DataTile label="ARR" value={deal.metrics?.arr} tone="green" />
            <DataTile label="Raise" value={deal.metrics?.askAmount} />
            <DataTile label="Valuation" value={deal.metrics?.valuation} />
            <DataTile label="Burn" value={deal.metrics?.burnRate} />
            <DataTile label="Sector" value={deal.sector?.[0]} tone="blue" />
          </div>
        </DetailSection>

        <DetailSection title="AI thesis" kicker={investmentReadiness}>
          <div className="thesis-card">
            <div className="score-orb">
              <span>Score</span>
              <strong>{score}</strong>
            </div>
            <p>{deal.aiAnalysis?.thesisAlignment || "No thesis alignment generated yet."}</p>
          </div>
        </DetailSection>

        <DetailSection title="Founder team" kicker={`${founders.length} people`}>
          <div className="founder-list">
            {founders.length > 0 ? (
              founders.map((founder, index) => <FounderRow founder={founder} key={`${founder.name}-${index}`} />)
            ) : (
              <div className="soft-empty">Founder details were not extracted.</div>
            )}
          </div>
        </DetailSection>

        <DetailSection title="Latest partner note" kicker="Context">
          <div className="note-card">{latestNote(deal)}</div>
        </DetailSection>
      </div>
    );
  };

  const content = (
    <div className="deal-room-backdrop" onClick={onClose}>
      <div className="deal-room" onClick={(event) => event.stopPropagation()}>
        <header className="deal-room__header">
          <div className="deal-room__identity">
            <div className="company-mark company-mark--xl">{deal.name?.charAt(0) || "C"}</div>
            <div>
              <span className="eyebrow">{deal.status}</span>
              <h1>{deal.name}</h1>
              <div className="deal-room__subline">
                <a href={`https://${deal.domain}`} target="_blank" rel="noopener noreferrer">
                  {deal.domain || "No domain"}
                </a>
                <span>{Array.isArray(deal.sector) ? deal.sector.join(" / ") : "Sector TBD"}</span>
              </div>
            </div>
          </div>

          <div className="deal-room__actions">
            <button className="button button--secondary" onClick={handleRunDiligence} disabled={isSearching}>
              {isSearching ? "Running diligence..." : "Run live diligence"}
            </button>
            <button className="button" onClick={onClose}>Close</button>
          </div>
        </header>

        <div className="deal-room__body">
          <main className="deal-room__main">
            <div className="panel-tabs">
              {PANELS.map((panel) => (
                <button
                  className={activePanel === panel ? "panel-tabs__item panel-tabs__item--active" : "panel-tabs__item"}
                  key={panel}
                  onClick={() => setActivePanel(panel)}
                >
                  {panel}
                </button>
              ))}
            </div>

            {renderPanel()}

            <DetailSection
              title="Live market intelligence"
              kicker="Web diligence"
              actions={
                <button className="text-button" onClick={handleRunDiligence} disabled={isSearching}>
                  Refresh
                </button>
              }
            >
              <div className="market-grid">
                <DataTile label="Market size" value={liveData.marketSize || "Run diligence"} tone="green" />
                <DataTile label="Sentiment" value={liveData.sentiment || "Unknown"} tone="blue" />
                <div className="market-card">
                  <span>Competitors</span>
                  <p>{liveData.competitors || "No live competitors captured yet."}</p>
                </div>
                <div className="market-card">
                  <span>Latest news</span>
                  <p>{liveData.news || "Run live diligence to pull current public signals."}</p>
                </div>
              </div>

              <div className="signal-grid">
                <SignalList title="Green flags" items={liveData.greenFlags} tone="green" />
                <SignalList title="Red flags" items={liveData.redFlags} tone="red" />
                <SignalList title="Comparables" items={liveData.comparables} tone="blue" />
              </div>
            </DetailSection>
          </main>

          <aside className="copilot-panel">
            <div className="copilot-panel__header">
              <span>OpenAI powered</span>
              <h2>Deal Copilot</h2>
              <p>Ask partner-level questions grounded in this company record.</p>
            </div>

            <div className="prompt-chips">
              {["What are the biggest risks?", "Summarize traction.", "What should I ask the founder?"].map((prompt) => (
                <button key={prompt} onClick={() => setChatMessage(prompt)}>
                  {prompt}
                </button>
              ))}
            </div>

            <div className="chat-feed">
              {chatHistory.map((message, index) => (
                <ChatMessage message={message} key={`${message.role}-${index}`} />
              ))}
              {isChatting && <div className="typing-indicator">AI is analyzing the deal record...</div>}
            </div>

            {chatError && <div className="chat-error">{chatError}</div>}

            <div className="chat-composer">
              <textarea
                value={chatMessage}
                onChange={(event) => setChatMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder="Ask about metrics, memo, risks, competitors..."
              />
              <button onClick={handleSendChat} disabled={isChatting || !chatMessage.trim()}>
                Send
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
}
