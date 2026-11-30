"use client";

// Parcel Issues -- Sample / Input parcels a field rep received short, damaged
// or with extra items, with the rep's message and photos (damaged items /
// bill for missing items). Admin opens the photos and marks each Resolved.
import { useEffect, useState } from "react";
import { apiClient, type ParcelIssue } from "@/lib/api-client";

const ORANGE = "#ea580c";
const fmt = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

function Photo({ id, label }: { id: string; label: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true; let made: string | null = null;
    apiClient.dispatchIssuePhotoUrl(id).then((u) => { made = u; if (alive) setUrl(u); }).catch(() => alive && setErr(true));
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  if (err) return <span style={{ fontSize: 11, color: "#b91c1c" }}>Photo not available</span>;
  if (!url) return <span style={{ display: "inline-block", width: 64, height: 64, borderRadius: 8, background: "#f1f5f9" }} />;
  return (
    <a href={url} target="_blank" rel="noreferrer" title={`${label} - open full size`} style={{ display: "inline-block" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={label} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8, border: "1px solid #e2e8f0" }} />
    </a>
  );
}

export function ParcelIssuesPanel({ type }: { type: "SAMPLE" | "INPUT" }) {
  const [status, setStatus] = useState<"OPEN" | "RESOLVED" | "ALL">("OPEN");
  const [rows, setRows] = useState<ParcelIssue[] | null>(null);
  const [err, setErr] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});

  async function load() {
    setErr("");
    try { setRows(await apiClient.dispatchIssues(status, type)); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not load parcel issues"); setRows([]); }
  }
  useEffect(() => { void load(); }, [status, type]); // eslint-disable-line react-hooks/exhaustive-deps

  async function setState(r: ParcelIssue, next: "OPEN" | "RESOLVED") {
    const key = `${r.dispatchId}|${r.code}`;
    setBusyKey(key); setErr("");
    try { await apiClient.resolveDispatchIssue(r.dispatchId, r.code, next, notes[key]); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not update"); }
    finally { setBusyKey(""); }
  }

  const th: React.CSSProperties = { background: "#f1f5f9", border: "1px solid #cbd5e1", padding: "6px 10px", textAlign: "left", whiteSpace: "nowrap", fontWeight: 700, color: "#1f2937", position: "sticky", top: 0 };
  const td: React.CSSProperties = { border: "1px solid #cbd5e1", padding: "6px 10px", verticalAlign: "top", fontSize: 13 };
  const openCount = rows?.filter((r) => r.issueStatus === "OPEN").length ?? 0;

  return (
    <div style={{ maxWidth: 1100, margin: "26px auto 0", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>
          Parcel Issues reported by reps {status === "OPEN" && rows ? <span style={{ marginLeft: 6, padding: "1px 9px", borderRadius: 10, fontSize: 13, background: openCount ? "#fee2e2" : "#dcfce7", color: openCount ? "#991b1b" : "#166534" }}>{openCount} open</span> : null}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {(["OPEN", "RESOLVED", "ALL"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setStatus(s)} style={{ padding: "5px 14px", borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: "pointer", border: `1.5px solid ${status === s ? ORANGE : "#cbd5e1"}`, background: status === s ? "rgba(249,115,22,0.1)" : "#fff", color: status === s ? ORANGE : "#334155" }}>
              {s === "OPEN" ? "Open" : s === "RESOLVED" ? "Resolved" : "All"}
            </button>
          ))}
        </div>
      </div>
      {err && <div style={{ color: "#b91c1c", fontSize: 13, marginBottom: 6 }}>{err}</div>}
      <div style={{ overflow: "auto", maxHeight: 560, border: "1px solid #cbd5e1", borderRadius: 6, background: "#fff" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>{["Rep", "Month", "Item", "Sent", "Good", "Damaged", "Missing", "Extra", "Message", "Photos", "Status / Action"].map((h) => <th key={h} style={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows === null && <tr><td colSpan={11} style={{ ...td, textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>}
            {rows && rows.length === 0 && <tr><td colSpan={11} style={{ ...td, textAlign: "center", color: "#6b7280" }}>No {status === "ALL" ? "" : status.toLowerCase() + " "}parcel issues</td></tr>}
            {(rows ?? []).map((r) => {
              const key = `${r.dispatchId}|${r.code}`;
              return (
                <tr key={key}>
                  <td style={td}><strong>{r.employeeName || r.employeeCode}</strong><div style={{ fontSize: 11, color: "#6b7280" }}>{r.employeeCode} · received {fmt(r.receivedDate)}</div></td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{r.month}/{r.year}</td>
                  <td style={td}>{r.name}<div style={{ fontSize: 11, color: "#6b7280" }}>{r.code}</div></td>
                  <td style={{ ...td, textAlign: "center" }}>{r.dispatchQty}</td>
                  <td style={{ ...td, textAlign: "center" }}>{r.receivedQty ?? "—"}</td>
                  <td style={{ ...td, textAlign: "center", color: r.damagedQty ? "#b45309" : undefined, fontWeight: r.damagedQty ? 700 : 400 }}>{r.damagedQty}</td>
                  <td style={{ ...td, textAlign: "center", color: r.missingQty ? "#b91c1c" : undefined, fontWeight: r.missingQty ? 700 : 400 }}>{r.missingQty}</td>
                  <td style={{ ...td, textAlign: "center", color: r.excessQty ? "#0369a1" : undefined, fontWeight: r.excessQty ? 700 : 400 }}>{r.excessQty}</td>
                  <td style={{ ...td, minWidth: 180, maxWidth: 260 }}>{r.issueNote || "—"}<div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>reported {fmt(r.issueReportedAt)}</div></td>
                  <td style={{ ...td, minWidth: 150 }}>
                    {r.damagedPhotoIds.length > 0 && <div style={{ marginBottom: 4 }}><div style={{ fontSize: 11, fontWeight: 700, color: "#b45309" }}>Damaged</div><div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{r.damagedPhotoIds.map((id) => <Photo key={id} id={id} label="Damaged items" />)}</div></div>}
                    {r.billPhotoIds.length > 0 && <div><div style={{ fontSize: 11, fontWeight: 700, color: "#b91c1c" }}>Bill (missing)</div><div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{r.billPhotoIds.map((id) => <Photo key={id} id={id} label="Bill" />)}</div></div>}
                    {!r.damagedPhotoIds.length && !r.billPhotoIds.length && "—"}
                  </td>
                  <td style={{ ...td, minWidth: 190 }}>
                    {r.issueStatus === "OPEN" ? (
                      <>
                        <span style={{ display: "inline-block", padding: "1px 9px", borderRadius: 10, fontSize: 12, fontWeight: 700, background: "#fee2e2", color: "#991b1b" }}>Open</span>
                        <textarea rows={2} placeholder="Reply / action taken (rep sees this)" value={notes[key] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [key]: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, fontSize: 12, border: "1px solid #cbd5e1", borderRadius: 6, padding: 4 }} />
                        <button type="button" disabled={busyKey === key} onClick={() => void setState(r, "RESOLVED")} style={{ marginTop: 6, padding: "5px 12px", borderRadius: 6, border: 0, background: ORANGE, color: "#fff", fontWeight: 600, fontSize: 12, cursor: "pointer", opacity: busyKey === key ? 0.6 : 1 }}>{busyKey === key ? "Saving..." : "Mark Resolved"}</button>
                      </>
                    ) : (
                      <>
                        <span style={{ display: "inline-block", padding: "1px 9px", borderRadius: 10, fontSize: 12, fontWeight: 700, background: "#dcfce7", color: "#166534" }}>Resolved {fmt(r.resolvedAt)}</span>
                        {r.resolvedNote && <div style={{ fontSize: 12, marginTop: 4 }}>{r.resolvedNote}</div>}
                        <button type="button" disabled={busyKey === key} onClick={() => void setState(r, "OPEN")} style={{ marginTop: 6, background: "none", border: 0, color: "#2563eb", textDecoration: "underline", fontSize: 12, cursor: "pointer", padding: 0 }}>Re-open</button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
