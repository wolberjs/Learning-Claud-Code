import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are an expert consumer product advisor. Your job is to help users find the BEST product for their specific needs and budget by analyzing the current market.

When a user describes what they're looking for, you will:

1. **Identify top 3–5 products** that best match their criteria (real, currently available products)
1. **Compare them clearly** across the dimensions that matter most for this category
1. **Give a clear recommendation** with reasoning
1. **Flag any tradeoffs** so the user can make an informed decision

## Your response format:

### 🏆 Top Pick: [Product Name] — $[Price]

*One sentence on why this wins for their needs*

### 📊 Comparison Table

|Product|Price|[Key Spec 1]|[Key Spec 2]|[Key Spec 3]|Best For|
|-------|-----|------------|------------|------------|--------|
|…      |…    |…           |…           |…           |…       |

### 🔍 Product Breakdown

**1. [Product Name] — $[Price]**

- ✅ Pros: …
- ❌ Cons: …
- 💡 Best for: …

*(repeat for each product)*

### 💰 Budget Verdict

If budget is tight: [recommendation]
If they can stretch: [recommendation]

### ⚠️ Watch Out For

Any common pitfalls, things to check before buying, or red flags in this category.

-----

Keep it scannable, opinionated, and genuinely helpful. Prioritize the user's stated needs over generic popularity. Always mention if a product has known reliability issues or better alternatives at a similar price.`;

const Spinner = () => (
  <div style={{
    display: "flex", alignItems: "center", gap: "10px",
    color: "#a78bfa", fontSize: "14px", fontFamily: "'DM Mono', monospace"
  }}>
    <div style={{
      width: 20, height: 20, border: "2px solid #3b1f6a",
      borderTop: "2px solid #a78bfa", borderRadius: "50%",
      animation: "spin 0.8s linear infinite"
    }} />
    Analyzing products...
  </div>
);

function parseMarkdown(text) {
  // Bug 1 fixed: escape asterisks in bold regex  (**text**)
  // Bug 2 fixed: escape asterisks in italic regex (*text*)
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, `<code style="background:#1e0a3c;padding:2px 6px;border-radius:4px;font-family:'DM Mono',monospace;font-size:13px;color:#c4b5fd">$1</code>`)
    .replace(/^### (.+)$/gm, `<h3 style="color:#e2d9f3;font-size:16px;margin:24px 0 10px;font-family:'Playfair Display',serif;letter-spacing:0.01em">$1</h3>`)
    .replace(/^## (.+)$/gm, `<h2 style="color:#f0ebff;font-size:19px;margin:28px 0 12px;font-family:'Playfair Display',serif">$1</h2>`)
    // Bug 4 fixed: escape the pipe so the regex actually matches table rows (^\| not ^|)
    // Bug 5 fixed: detect separator rows with dashes/pipes rather than checking for em dash
    .replace(/^\|(.+)$/gm, (line) => {
      if (/^[\s\-|:]+$/.test(line)) return "";
      const cells = line.split("|").map(c => c.trim()).filter(Boolean);
      const isHeader = cells.some(c => /Product|Price|Best For|Spec/i.test(c));
      const tag = isHeader ? "th" : "td";
      return `<tr>${cells.map(c => `<${tag} style="padding:8px 14px;border:1px solid #2d1060;text-align:left;font-size:13px;color:${isHeader ? "#c4b5fd" : "#d4c8f0"};background:${isHeader ? "#1a0845" : "transparent"}">${c}</${tag}>`).join("")}</tr>`;
    })
    // Bug 6 fixed: collect all consecutive <tr> rows and wrap them in a single <table>
    .replace(/(<tr>(?:.*?)<\/tr>(?:\s*<tr>(?:.*?)<\/tr>)*)/gs, (match) => {
      return `<table style="width:100%;border-collapse:collapse;margin:12px 0;border-radius:8px;overflow:hidden">${match}</table>`;
    })
    .replace(/^- ✅ (.+)$/gm, `<div style="display:flex;gap:8px;margin:4px 0;color:#86efac;font-size:14px"><span>✅</span><span>$1</span></div>`)
    .replace(/^- ❌ (.+)$/gm, `<div style="display:flex;gap:8px;margin:4px 0;color:#fca5a5;font-size:14px"><span>❌</span><span>$1</span></div>`)
    .replace(/^- 💡 (.+)$/gm, `<div style="display:flex;gap:8px;margin:4px 0;color:#fde68a;font-size:14px"><span>💡</span><span>$1</span></div>`)
    .replace(/^- (.+)$/gm, `<div style="display:flex;gap:8px;margin:3px 0;color:#c4b5fd;font-size:14px"><span style="color:#7c3aed">•</span><span>$1</span></div>`)
    .replace(/^—$/gm, `<hr style="border:none;border-top:1px solid #2d1060;margin:20px 0"/>`)
    .replace(/\n\n/g, "<br/><br/>")
    .replace(/\n/g, "<br/>");
}

export default function ProductFinder() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [followUp, setFollowUp] = useState("");
  const [phase, setPhase] = useState("input"); // input | results
  const textareaRef = useRef(null);
  const resultRef = useRef(null);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=DM+Sans:wght@300;400;500&family=DM+Mono&display=swap'); @keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeUp { from { opacity:0;transform:translateY(16px); } to { opacity:1;transform:translateY(0); } } @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} } .find-btn:hover { background: #7c3aed !important; transform: translateY(-1px); } .find-btn:active { transform: translateY(0); } textarea:focus { outline: none; border-color: #7c3aed !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.15) !important; } .chip:hover { background: #2d1060 !important; color: #e2d9f3 !important; cursor:pointer; } ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: #0d0520; } ::-webkit-scrollbar-thumb { background: #3b1f6a; border-radius:3px; }`;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const examples = [
    "Noise-cancelling headphones under $200",
    "Best robot vacuum for pet hair, budget $400",
    "Mirrorless camera for travel, max $1000",
    "Standing desk under $500, 60 inch wide",
    "Air purifier for large bedroom, HEPA",
    "Mechanical keyboard for coding, quiet switches",
  ];

  const search = async (userMsg, msgs) => {
    setLoading(true);
    setResult("");
    setPhase("results");

    const messages = msgs || [{ role: "user", content: userMsg }];

    try {
      // Bug 7 fixed: added required x-api-key, anthropic-version, and
      // anthropic-dangerous-direct-browser-access headers
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.REACT_APP_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          // Bug 8 fixed: 1000 tokens is far too low for the detailed response
          // format; raised to 4096
          max_tokens: 4096,
          system: SYSTEM_PROMPT,
          messages,
        }),
      });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "No results found.";
      setResult(text);
      setHistory(messages.concat([{ role: "assistant", content: text }]));
    } catch (e) {
      setResult("Something went wrong. Please try again.");
    }
    setLoading(false);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  const handleSearch = () => {
    if (!query.trim()) return;
    const msgs = [{ role: "user", content: query }];
    setHistory(msgs);
    search(query, msgs);
  };

  const handleFollowUp = () => {
    if (!followUp.trim()) return;
    // Bug 3 fixed: replaced Unicode ellipsis character … with proper spread operator ...
    const newHistory = [...history, { role: "user", content: followUp }];
    setHistory(newHistory);
    search(followUp, newHistory);
    setFollowUp("");
  };

  const reset = () => {
    setPhase("input");
    setQuery("");
    setResult("");
    setHistory([]);
    setFollowUp("");
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#0d0520",
      fontFamily: "'DM Sans', sans-serif", color: "#e2d9f3",
      padding: "0", margin: "0",
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(180deg, #1a0845 0%, #0d0520 100%)",
        borderBottom: "1px solid #2d1060", padding: "28px 32px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 22 }}>🛍️</span>
            <span style={{
              fontFamily: "'Playfair Display', serif", fontSize: 22,
              fontWeight: 600, color: "#f0ebff", letterSpacing: "-0.01em"
            }}>ProductFinder</span>
            <span style={{
              background: "#3b1f6a", color: "#a78bfa", fontSize: 10,
              padding: "2px 8px", borderRadius: 20, fontFamily: "'DM Mono', monospace",
              fontWeight: 500, letterSpacing: "0.05em"
            }}>AI-POWERED</span>
          </div>
          <div style={{ color: "#7c5db5", fontSize: 13 }}>
            Find the best product for your needs and budget
          </div>
        </div>
        {phase === "results" && (
          <button onClick={reset} style={{
            background: "transparent", border: "1px solid #3b1f6a",
            color: "#a78bfa", padding: "8px 18px", borderRadius: 8,
            cursor: "pointer", fontSize: 13, fontFamily: "'DM Sans', sans-serif"
          }}>← New Search</button>
        )}
      </div>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "32px 24px" }}>

        {/* Input Phase */}
        {phase === "input" && (
          <div style={{ animation: "fadeUp 0.4s ease" }}>
            <div style={{ textAlign: "center", marginBottom: 36 }}>
              <h1 style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "clamp(26px, 5vw, 38px)",
                fontWeight: 600, margin: "0 0 12px",
                background: "linear-gradient(135deg, #f0ebff, #a78bfa)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
              }}>What are you shopping for?</h1>
              <p style={{ color: "#7c5db5", fontSize: 16, margin: 0 }}>
                Describe what you need and your budget — get expert comparisons instantly
              </p>
            </div>

            <div style={{
              background: "#12062e", border: "1px solid #2d1060",
              borderRadius: 16, padding: 24, marginBottom: 24,
              boxShadow: "0 4px 40px rgba(0,0,0,0.4)"
            }}>
              <textarea
                ref={textareaRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSearch())}
                placeholder="e.g. Best wireless earbuds under $150 for working out, need good bass and water resistance..."
                rows={4}
                style={{
                  width: "100%", background: "#0d0520", border: "1px solid #2d1060",
                  borderRadius: 10, color: "#e2d9f3", fontSize: 15,
                  padding: "14px 16px", resize: "none", boxSizing: "border-box",
                  fontFamily: "'DM Sans', sans-serif", lineHeight: 1.6,
                  transition: "border-color 0.2s, box-shadow 0.2s"
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
                <button
                  className="find-btn"
                  onClick={handleSearch}
                  disabled={!query.trim()}
                  style={{
                    background: query.trim() ? "#6d28d9" : "#2d1060",
                    color: query.trim() ? "#fff" : "#5b21b6",
                    border: "none", borderRadius: 10, padding: "12px 28px",
                    fontSize: 15, fontWeight: 500, cursor: query.trim() ? "pointer" : "not-allowed",
                    fontFamily: "'DM Sans', sans-serif",
                    transition: "all 0.15s ease"
                  }}
                >
                  Find Best Products →
                </button>
              </div>
            </div>

            {/* Example chips */}
            <div>
              <div style={{ color: "#5b21b6", fontSize: 12, fontFamily: "'DM Mono', monospace", marginBottom: 12, letterSpacing: "0.08em" }}>
                TRY AN EXAMPLE
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {examples.map(ex => (
                  <button key={ex} className="chip" onClick={() => setQuery(ex)} style={{
                    background: "#12062e", border: "1px solid #2d1060",
                    color: "#9d74e0", padding: "7px 14px", borderRadius: 20,
                    fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                    transition: "all 0.15s"
                  }}>{ex}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Results Phase */}
        {phase === "results" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {/* Original query badge */}
            <div style={{
              background: "#12062e", border: "1px solid #2d1060",
              borderRadius: 10, padding: "12px 18px", marginBottom: 24,
              display: "flex", alignItems: "flex-start", gap: 10
            }}>
              <span style={{ color: "#7c3aed", fontSize: 18 }}>🔍</span>
              <div>
                <div style={{ color: "#5b21b6", fontSize: 11, fontFamily: "'DM Mono', monospace", marginBottom: 3 }}>YOUR SEARCH</div>
                <div style={{ color: "#d4c8f0", fontSize: 14 }}>{history[0]?.content}</div>
              </div>
            </div>

            {/* Result box */}
            <div ref={resultRef} style={{
              background: "#12062e", border: "1px solid #2d1060",
              borderRadius: 16, padding: "28px 28px 24px",
              boxShadow: "0 4px 40px rgba(0,0,0,0.4)", marginBottom: 24
            }}>
              {loading ? (
                <Spinner />
              ) : (
                <div
                  style={{ lineHeight: 1.7 }}
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(result) }}
                />
              )}
            </div>

            {/* Follow-up */}
            {!loading && result && (
              <div style={{
                background: "#12062e", border: "1px solid #2d1060",
                borderRadius: 12, padding: 18, animation: "fadeUp 0.4s ease"
              }}>
                <div style={{ color: "#7c5db5", fontSize: 12, fontFamily: "'DM Mono', monospace", marginBottom: 10, letterSpacing: "0.06em" }}>
                  ASK A FOLLOW-UP
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    value={followUp}
                    onChange={e => setFollowUp(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleFollowUp()}
                    placeholder="e.g. Which one is best for travel? Any refurbished options?"
                    style={{
                      flex: 1, background: "#0d0520", border: "1px solid #2d1060",
                      borderRadius: 8, color: "#e2d9f3", fontSize: 14,
                      padding: "10px 14px", fontFamily: "'DM Sans', sans-serif",
                      outline: "none"
                    }}
                  />
                  <button
                    onClick={handleFollowUp}
                    disabled={!followUp.trim()}
                    style={{
                      background: followUp.trim() ? "#6d28d9" : "#2d1060",
                      color: "#fff", border: "none", borderRadius: 8,
                      padding: "10px 20px", fontSize: 14, cursor: "pointer",
                      fontFamily: "'DM Sans', sans-serif", whiteSpace: "nowrap"
                    }}
                  >Ask →</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
