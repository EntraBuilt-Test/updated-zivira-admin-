"use client";

// Shown in Admin where a screen moved to the HR portal (Admin is view-only for employees).
export function HrOnlyPanel({ title, what }: { title: string; what: string }) {
  return (
    <div style={{ maxWidth: 640, margin: "40px auto", padding: 24, borderRadius: 12, background: "#fff7ed", border: "1px solid #fdba74", color: "#431407" }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#ea580c" }}>Moved to HR</div>
      <h2 style={{ margin: "6px 0 10px", fontSize: 20, fontWeight: 700, color: "#9a3412" }}>{title}</h2>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
        {what} is now done by HR in the HR portal: <strong>Employee Directory</strong>. Admin can view employees and all reports, but cannot change employee data.
      </p>
    </div>
  );
}
