"use client";

// Options -> Change Password (same screen as HR's Change Password).
// Pick the employee -> Employee Code (username) and the old password fill in
// automatically. Passwords are stored one-way (bcrypt), so the old password
// can only be shown while it is still the standard one; otherwise use
// "Reset to standard password".
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { apiClient } from "@/lib/api-client";

type Emp = { employeeCode: string; name: string; designation?: string; territory?: string; status?: string };
type Status = { username: string; hasLogin: boolean; active: boolean; isStandardPassword: boolean; currentPassword: string | null };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const lc = (v: unknown) => s(v).trim().toLowerCase();

function EmployeePicker({ employees, value, onChange }: { employees: Emp[]; value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const label = (e: Emp) => `${e.name} - ${e.designation || "—"} - ${s(e.territory) || "—"} (${e.employeeCode})`;
  const list = useMemo(() => {
    const t = lc(q);
    return employees.filter((e) => !t || [e.name, e.employeeCode, e.designation, e.territory].some((v) => lc(v).includes(t))).slice(0, 200);
  }, [employees, q]);
  const current = employees.find((e) => e.employeeCode === value);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="input flex items-center justify-between text-sm" style={{ height: 42, textAlign: "left" }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: current ? undefined : "var(--muted)" }}>{current ? label(current) : "Select employee"}</span>
        <ChevronDown size={16} style={{ color: "var(--muted)", flexShrink: 0, marginLeft: 8 }} />
      </button>
      {open && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "calc(100% + 4px)", zIndex: 60, background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 6, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
          <div style={{ padding: 8, borderBottom: "1px solid var(--border)" }}>
            <input autoFocus className="input text-sm" placeholder="Search name or employee code..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div style={{ maxHeight: 300, overflowY: "auto", padding: "6px 0" }}>
            {list.length === 0 && <div style={{ padding: "8px 16px", fontSize: 13, color: "var(--muted)" }}>No employee found</div>}
            {list.map((e) => {
              const sel = e.employeeCode === value;
              return (
                <button
                  key={e.employeeCode}
                  type="button"
                  className={sel ? "cs-option cs-option-selected" : "cs-option"}
                  onClick={() => { onChange(e.employeeCode); setOpen(false); setQ(""); }}
                  style={{ padding: "8px 16px", fontSize: 13, border: "none", borderLeft: sel ? "3px solid #f97316" : "3px solid transparent", background: sel ? "rgba(249,115,22,0.1)" : "transparent", color: sel ? "#f97316" : "var(--ink)", fontWeight: sel ? 600 : 400, cursor: "pointer" }}
                >
                  {label(e)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminChangePasswordPanel() {
  const [employees, setEmployees] = useState<Emp[]>([]);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [checking, setChecking] = useState(false);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showOld, setShowOld] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    apiClient.employees()
      .then((r) => setEmployees((r.data as unknown as Emp[]).filter((e) => e.status !== "INACTIVE").sort((a, b) => s(a.name).localeCompare(s(b.name)))))
      .catch((e) => setMsg({ ok: false, text: e instanceof Error ? e.message : "Unable to load employees" }));
  }, []);

  useEffect(() => {
    setStatus(null); setOldPw(""); setNewPw(""); setConfirmPw(""); setMsg(null);
    if (!code) return;
    setChecking(true);
    apiClient.employeeLoginStatus(code)
      .then((r) => { setStatus(r.data); setOldPw(r.data.currentPassword ?? ""); })
      .catch((e) => setMsg({ ok: false, text: e instanceof Error ? e.message : "Unable to read the login" }))
      .finally(() => setChecking(false));
  }, [code]);

  async function save() {
    setMsg(null);
    if (!code) return setMsg({ ok: false, text: "Select the employee." });
    if (!oldPw) return setMsg({ ok: false, text: "Enter the old password." });
    if (newPw.length < 6) return setMsg({ ok: false, text: "New password must be at least 6 characters." });
    if (newPw !== confirmPw) return setMsg({ ok: false, text: "New password and Confirm password do not match." });
    setBusy(true);
    try {
      await apiClient.changeEmployeePassword(code, oldPw, newPw);
      setMsg({ ok: true, text: `Password changed. Username: ${code.toLowerCase()}  New password: ${newPw}` });
      setStatus((st) => (st ? { ...st, isStandardPassword: false, currentPassword: null } : st));
      setOldPw(""); setNewPw(""); setConfirmPw("");
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Unable to change the password" }); }
    finally { setBusy(false); }
  }
  async function resetLogin() {
    if (!code) return;
    setBusy(true); setMsg(null);
    try {
      const r = await apiClient.resetEmployeeLogin(code);
      setMsg({ ok: true, text: `Login ${r.data.created ? "created" : "reset"}. Username: ${r.data.username}  Password: ${r.data.password}` });
      const st = await apiClient.employeeLoginStatus(code);
      setStatus(st.data); setOldPw(st.data.currentPassword ?? "");
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Unable to reset the login" }); }
    finally { setBusy(false); }
  }
  function clear() { setCode(""); setStatus(null); setOldPw(""); setNewPw(""); setConfirmPw(""); setMsg(null); }

  const lbl: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 500, color: "var(--text-secondary, #64748b)" };
  const small = (color: string): React.CSSProperties => ({ fontSize: 12, fontWeight: 400, color });

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#ea580c" }}>Options</div>
      <h2 style={{ margin: "4px 0 16px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>Password Maintenance</h2>
      <div style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Select the employee. The Employee Code and the old password fill in automatically.</p>
        <label style={lbl}>Employee
          <EmployeePicker employees={employees} value={code} onChange={setCode} />
        </label>
        <label style={lbl}>Employee Code (Username)
          <input readOnly className="input" style={{ height: 42, fontWeight: 600, background: "var(--surface-subtle, #f3f4f6)" }} value={code ? `${code}  (login: ${code.toLowerCase()})` : ""} placeholder="Fills in when you select the employee" />
        </label>
        <label style={lbl}>Old Password
          <div style={{ position: "relative" }}>
            <input type={showOld ? "text" : "password"} className="input" style={{ height: 42, paddingRight: 56 }} value={oldPw} onChange={(e) => setOldPw(e.target.value)} placeholder={checking ? "Checking..." : status && !status.isStandardPassword ? "Changed by the employee - type it if known" : ""} />
            <button type="button" onClick={() => setShowOld((v) => !v)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 12, fontWeight: 600, color: "var(--muted)", background: "none", border: 0, cursor: "pointer" }}>{showOld ? "Hide" : "Show"}</button>
          </div>
          {status && (status.hasLogin ? (status.isStandardPassword ? (
            <span style={small("#067a06")}>Standard password - filled in automatically.</span>
          ) : (
            <span style={small("#b45309")}>This password was changed earlier, so it cannot be shown (passwords are stored locked/encrypted).{" "}
              <button type="button" disabled={busy} onClick={() => void resetLogin()} style={{ background: "none", border: 0, padding: 0, textDecoration: "underline", fontWeight: 600, color: "#b45309", cursor: "pointer" }}>Reset to standard password (&quot;password&quot;)</button>
            </span>
          )) : (
            <span style={small("#b91c1c")}>This employee has no login yet.{" "}
              <button type="button" disabled={busy} onClick={() => void resetLogin()} style={{ background: "none", border: 0, padding: 0, textDecoration: "underline", fontWeight: 600, color: "#b91c1c", cursor: "pointer" }}>Create login</button>
            </span>
          ))}
        </label>
        <label style={lbl}>New Password
          <input type="password" className="input" style={{ height: 42 }} value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="At least 6 characters" />
        </label>
        <label style={lbl}>Confirm Password
          <input type="password" className="input" style={{ height: 42 }} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
        </label>
        {msg && <div style={{ fontSize: 13, fontWeight: 600, color: msg.ok ? "#067a06" : "#b91c1c" }}>{msg.text}</div>}
        <div style={{ display: "flex", gap: 12 }}>
          <button type="button" className="button" disabled={busy} onClick={() => void save()}>{busy ? "Saving..." : "Save"}</button>
          <button type="button" className="button" disabled={busy} onClick={clear}>Clear</button>
        </div>
      </div>
    </div>
  );
}
