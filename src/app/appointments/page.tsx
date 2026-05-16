"use client";

import { useAuth } from "@/components/auth-context";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import type { AppointmentStatus, MyAppointment } from "@/lib/api-types";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const STATUSES: Array<{ label: string; value: "" | AppointmentStatus; color: string; bg: string }> = [
  { label: "All", value: "", color: "var(--text-300)", bg: "var(--surface-100)" },
  { label: "Pending", value: "PENDING", color: "#b45309", bg: "rgba(180,83,9,0.08)" },
  { label: "Confirmed", value: "CONFIRMED", color: "#065f46", bg: "rgba(6,95,70,0.08)" },
  { label: "Cancelled", value: "CANCELLED", color: "#991b1b", bg: "rgba(153,27,27,0.08)" },
  { label: "Completed", value: "COMPLETED", color: "var(--text-200)", bg: "var(--surface-100)" },
  { label: "Rejected", value: "REJECTED", color: "#7c2d12", bg: "rgba(124,45,18,0.08)" },
];

function statusChip(status: AppointmentStatus) {
  const s = STATUSES.find((x) => x.value === status) || STATUSES[0];
  return {
    color: s.color,
    bg: s.bg,
  };
}

export default function MyAppointmentsPage() {
  const { token, user } = useAuth();

  /* ── Gate ── */
  if (!token) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <div
          className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-300)" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
        </div>
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-100)" }}>My appointments</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-300)" }}>
          <Link href="/login" className="font-semibold underline underline-offset-2" style={{ color: "var(--accent)" }}>
            Log in
          </Link>{" "}
          to view and manage your appointments.
        </p>
      </main>
    );
  }

  if (user?.role !== "PATIENT") {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <div
          className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-300)" strokeWidth="1.5">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        </div>
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-100)" }}>My appointments</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-300)" }}>This page is for patient accounts.</p>
      </main>
    );
  }

  const [status, setStatus] = useState<"" | AppointmentStatus>("");
  const [items, setItems] = useState<MyAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", "50");
    if (status) params.set("status", status);
    return params.toString();
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    apiRequest<{ items: MyAppointment[]; page: number; limit: number; total: number }>(`/appointments/my?${queryString}`, {
      method: "GET",
      token,
    })
      .then((res) => { if (!cancelled) setItems(res.data.items); })
      .catch((e: any) => { if (!cancelled) setError(e?.message ? String(e.message) : "Failed to load appointments"); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [queryString, token]);

  async function cancelAppointment(id: string) {
    if (!token) return;
    const reason = window.prompt("Cancellation reason (min 3 characters):");
    if (!reason) return;
    try {
      await apiRequest(`/appointments/${id}/cancel`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ cancellationReason: reason }),
      });
      setItems((prev) => prev.map((a) =>
        a.id === id ? { ...a, status: "CANCELLED", cancellationReason: reason } as MyAppointment : a,
      ));
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Cancel failed");
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
          >
            My appointments
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-300)" }}>
            Cancel pending or confirmed appointments.
          </p>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s.label}
              onClick={() => setStatus(s.value)}
              className="px-3 py-1.5 text-xs font-medium rounded-full transition-all"
              style={{
                background: status === s.value ? s.color : "var(--surface-100)",
                color: status === s.value ? "#fff" : s.color,
                border: `1px solid ${status === s.value ? s.color : "var(--border-subtle)"}`,
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          className="mb-6 rounded-[var(--radius-md)] px-4 py-3 text-sm"
          style={{
            background: "rgba(180,50,30,0.07)",
            border: "1px solid rgba(180,50,30,0.18)",
            color: "var(--text-200)",
          }}
        >
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div
            className="rounded-[var(--radius-lg)] px-6 py-10 text-center"
            style={{
              background: "var(--surface-100)",
              border: "1px solid var(--border-subtle)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div className="h-3 w-24 mx-auto rounded animate-pulse" style={{ background: "var(--surface-200)" }} />
          </div>
        ) : items.length === 0 ? (
          <div
            className="rounded-[var(--radius-lg)] px-6 py-10 text-center"
            style={{
              background: "var(--surface-100)",
              border: "1px solid var(--border-subtle)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <p className="text-sm" style={{ color: "var(--text-300)" }}>No appointments found.</p>
          </div>
        ) : (
          items.map((a) => {
            const chip = statusChip(a.status);
            const cancellable = a.status === "PENDING" || a.status === "CONFIRMED";
            return (
              <div
                key={a.id}
                className="rounded-[var(--radius-lg)] px-6 py-5 transition-colors"
                style={{
                  background: "var(--surface-50)",
                  boxShadow: "var(--shadow-card)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: "var(--text-100)" }}>
                      Dr. {a.doctor.user.firstName} {a.doctor.user.lastName}{" "}
                      <span style={{ color: "var(--text-300)", fontWeight: 400 }} className="hidden sm:inline">·</span>{" "}
                      <span style={{ color: "var(--text-300)" }}>{a.doctor.specialty.name}</span>
                    </div>
                    <div className="mt-1.5 text-xs flex items-center gap-1.5" style={{ color: "var(--text-300)" }}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      {new Date(a.slot.startTime).toLocaleString()} – {new Date(a.slot.endTime).toLocaleTimeString()}
                    </div>
                    {a.notes && (
                      <p className="mt-2 text-xs" style={{ color: "var(--text-300)" }}>
                        <span className="font-medium">Notes:</span> {a.notes}
                      </p>
                    )}
                    {a.cancellationReason && (
                      <p className="mt-1.5 text-xs" style={{ color: "var(--text-300)" }}>
                        <span className="font-medium">Cancellation:</span> {a.cancellationReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
                      style={{ background: chip.bg, color: chip.color }}
                    >
                      {a.status}
                    </span>
                    {cancellable && (
                      <button
                        onClick={() => cancelAppointment(a.id)}
                        className="rounded-[var(--radius-md)] border border-[var(--border)]
                                   px-3 py-1.5 text-xs font-semibold transition-colors"
                        style={{ color: "#7c2d12" }}
                        onMouseEnter={(e) => { (e.currentTarget.style.background = "rgba(124,45,18,0.06)"); }}
                        onMouseLeave={(e) => { (e.currentTarget.style.background = "transparent"); }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
