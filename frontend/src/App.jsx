import { useState } from "react";
import "./App.css";

// Backend address. Change it in frontend/.env (VITE_API_URL) when the API moves.
const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const LOW_CONFIDENCE = 0.5;

// Each tab posts JSON to its own endpoint and expects { label, confidence, probabilities? } back.
const MODES = {
  message: { name: "Message", path: "/predict/message", field: "text", hint: "Paste the text of a suspicious message or email." },
  url: { name: "URL", path: "/predict/url", field: "url", hint: "Paste a link you want to check." },
};

const isSafe = (label) => /not-malicious|legit|benign|safe/i.test(label);

export default function App() {
  const [mode, setMode] = useState("message");
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const m = MODES[mode];

  async function scan() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(API + m.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [m.field]: input }),
      });
      if (!res.ok) throw new Error("server replied " + res.status);
      setResult(await res.json());
    } catch (e) {
      setError("Could not get an answer from " + API + ". Check that the model server is running (" + e.message + ").");
    } finally {
      setBusy(false);
    }
  }

  const unsure = result && result.confidence < LOW_CONFIDENCE;
  const bars = result && result.probabilities ? Object.entries(result.probabilities).sort((a, b) => b[1] - a[1]) : [];

  return (
    <main className="page">
      <h1>Threat Scanner</h1>
      <p className="lede">Check a message or link and see what kind of threat it looks like, and how sure the model is.</p>

      <div className="tabs" role="tablist">
        {Object.entries(MODES).map(([key, v]) => (
          <button key={key} role="tab" aria-selected={mode === key} className={mode === key ? "tab on" : "tab"}
            onClick={() => { setMode(key); setInput(""); setResult(null); setError(""); }}>
            {v.name}
          </button>
        ))}
      </div>

      <label htmlFor="in" className="hint">{m.hint}</label>
      <textarea id="in" rows={mode === "url" ? 2 : 7} value={input} onChange={(e) => setInput(e.target.value)} />
      <button className="scan" onClick={scan} disabled={busy || !input.trim()}>
        {busy ? "Scanning..." : "Scan " + m.name.toLowerCase()}
      </button>

      {error && <p className="error" role="alert">{error}</p>}

      {result && (
        <section className={"verdict " + (isSafe(result.label) ? "safe" : "threat")} aria-live="polite">
          <p className="word">{result.label}</p>
          <p className="conf">{Math.round(result.confidence * 100)}% sure</p>
          {unsure && <p className="note">The model is not sure about this one. Treat it as suspicious.</p>}
          {bars.length > 0 && (
            <ul className="bars">
              {bars.map(([name, p]) => (
                <li key={name}>
                  <span>{name}</span>
                  <div className="track"><div className="fill" style={{ width: p * 100 + "%" }} /></div>
                  <span className="pct">{Math.round(p * 100)}%</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
