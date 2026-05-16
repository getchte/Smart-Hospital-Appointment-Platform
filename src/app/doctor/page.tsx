"use client";

import { useAuth } from "@/components/auth-context";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import type { DoctorAppointment } from "@/lib/api-types";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type SlotInput = { startTime: string; endTime: string };
function toIsoLocal(date: string, time: string) {
  return new Date(`${date}T${time}:00`).toISOString();
}

const STATUS_STYLES: Record<DoctorAppointment["status"], { bg: string; color: string }> = {
  PENDING:   { bg: "rgba(180,83,9,0.09)",   color: "#b45309" },
  CONFIRMED: { bg: "rgba(6,95,70,0.09)",    color: "#065f46" },
  CANCELLED: { bg: "rgba(153,27,27,0.09)",  color: "#991b1b" },
  COMPLETED: { bg: "rgba(100,100,100,0.09)",color: "var(--text-300)" },
  REJECTED:  { bg: "rgba(124,45,18,0.09)",  color: "#7c2d12" },
};

export default function DoctorDashboardPage() {
  const { token, user } = useAuth();

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [pendingSlots, setPendingSlots] = useState<SlotInput[]>([]);
  const [creatingSlots, setCreatingSlots] = useState(false);
  const [createMessage, setCreateMessage] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUse = Boolean(token && user?.role === "DOCTOR");

  const slotPreview = useMemo(() => {
    if (!date || !startTime || !endTime) return null;
    const start = new Date(`${date}T${startTime}:00`);
    const end = new Date(`${date}T${endTime}:00`);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
    return { start, end };
  }, [date, endTime, startTime]);

  function addSlot() {
    setError(null);
    setCreateMessage(null);
    if (!date || !startTime || !endTime) return setError("Pick date, start time, and end time.");
    if (!slotPreview) return setError("Invalid date/time.");
    if (slotPreview.end <= slotPreview.start) return setError("End time must be after start time.");

    const slot: SlotInput = { startTime: toIsoLocal(date, startTime), endTime: toIsoLocal(date, endTime) };
    setPendingSlots((prev) => [...prev, slot]);
    setStartTime("");
    setEndTime("");
  }

  async function createAvailability() {
    if (!token) return;
    if (pendingSlots.length === 0) return;
    setCreatingSlots(true);
    setError(null);
    setCreateMessage(null);

    try {
      const res = await apiRequest<{ createdCount: number }>("/doctors/availability", {
        method: "POST",
        token,
        body: JSON.stringify({ slots: pendingSlots }),
      });
      setCreateMessage(`Published ${res.data.createdCount} slot${res.data.createdCount > 1 ? "s" : ""}.`);
      setPendingSlots([]);
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Failed to publish availability");
    } finally {
      setCreatingSlots(false);
    }
  }

  async function loadAppointments() {
    if (!token) return;
    setLoadingAppointments(true);
    setError(null);
    try {
      const res = await apiRequest<{ items: DoctorAppointment[] }>("/doctors/appointments", { method: "GET", token });
      setAppointments(res.data.items);
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Failed to load appointments");
    } finally {
      setLoadingAppointments(false);
    }
  }

  async function setStatus(id: string, status: "CONFIRMED" | "REJECTED" | "COMPLETED") {
    if (!token) return;
    setError(null);
    try {
      await apiRequest(`/appointments/${id}/status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ status }),
      });
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Failed to update status");
    }
  }

  useEffect(() => {
    if (!canUse) return;
    loadAppointments().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUse]);

  if (!token) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-16 text-center">
        <div
          className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-300)" strokeWidth="1.5">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        </div>
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-100)" }}>Doctor dashboard</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-300)" }}>
          <Link href="/login" className="font-semibold underline underline-offset-2" style={{ color: "var(--accent)" }}>
            Log in
          </Link>{" "}
          to manage availability and appointments.
        </p>
      </main>
    );
  }

  if (user?.role !== "DOCTOR") {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-100)" }}>Doctor dashboard</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-300)" }}>This page is for doctor accounts.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
          >
            Doctor dashboard
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-300)" }}>
            Create availability and manage upcoming appointments.
          </p>
        </div>
        <button
          onClick={loadAppointments}
          className="self-start rounded-[var(--radius-md)] border border-[var(--border)]
                     px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
          style={{ color: "var(--text-200)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-100)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div
          className="mt-6 mb-0 rounded-[var(--radius-md)] px-4 py-3 text-sm"
          style={{
            background: "rgba(180,50,30,0.07)",
            border: "1px solid rgba(180,50,30,0.18)",
            color: "var(--text-200)",
          }}
        >
          {error}
        </div>
      )}

      {/* ── Availability card ── */}
      <section
        className="mt-6 rounded-[var(--radius-lg)] overflow-hidden"
        style={{
          background: "var(--surface-50)",
          boxShadow: "var(--shadow-raised)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{
            background: "color-mix(in oklab, var(--surface-100) 100%, transparent)",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <div>
            <h2 className="text-sm font-semibold" style={{ color: "var(--text-100)" }}>Availability</h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-300)" }}>Add slots, then publish them for patients to book.</p>
          </div>
        </div>

        <div className="px-6 py-5">
          {createMessage && (
            <div
              className="mb-4 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm"
              style={{
                background: "rgba(34,120,70,0.07)",
                border: "1px solid rgba(34,120,70,0.18)",
                color: "var(--text-200)",
              }}
            >
              {createMessage}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Start time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                End time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addSlot}
              className="rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold text-white transition-all"
              style={{
                background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
                boxShadow: "var(--shadow-button)",
              }}
            >
              + Add slot
            </button>
            <button
              type="button"
              disabled={creatingSlots || pendingSlots.length === 0}
              className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-sm font-semibold transition-all disabled:opacity-50"
              style={{ color: "var(--text-200)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-100)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              {creatingSlots ? "Publishing…" : `Publish ${pendingSlots.length} slot${pendingSlots.length !== 1 ? "s" : ""}`}
            </button>
          </div>

          {pendingSlots.length > 0 && (
            <div
              className="mt-4 rounded-[var(--radius-md)] px-4 py-3 text-sm"
              style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
            >
              <div className="text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--text-300)" }}>
                Pending slots
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm" style={{ color: "var(--text-200)" }}>
                {pendingSlots.map((s, idx) => (
                  <li key={`${s.startTime}-${idx}`} className="flex items-center gap-2">
                    <span>
                      {new Date(s.startTime).toLocaleString()} – {new Date(s.endTime).toLocaleTimeString()}
                    </span>
                    <button
                      className="text-xs font-semibold"
                      style={{ color: "var(--accent)" }}
                      onClick={() => setPendingSlots((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* ── Appointments card ── */}
      <section
        className="mt-6 rounded-[var(--radius-lg)] overflow-hidden"
        style={{
          background: "var(--surface-50)",
          boxShadow: "var(--shadow-raised)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{
            background: "color-mix(in oklab, var(--surface-100) 100%, transparent)",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <div>
            <h2 className="text-sm font-semibold" style={{ color: "var(--text-100)" }}>Upcoming appointments</h2>
          </div>
          <span className="text-xs font-medium" style={{ color: "var(--text-300)" }}>{appointments.length} item{appointments.length !== 1 ? "s" : ""}</span>
        </div>

        <div className="px-6 py-5">
          {loadingAppointments ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-20 rounded-[var(--radius-md)] animate-pulse" style={{ background: "var(--surface-100)" }} />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="rounded-[var(--radius-md)] px-4 py-8 text-center text-sm" style={{ color: "var(--text-300)" }}>
              No upcoming appointments.
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((a) => {
                const styles = STATUS_STYLES[a.status] || STATUS_STYLES.PENDING;
                return (
                  <div
                    key={a.id}
                    className="rounded-[var(--radius-md)] px-5 py-4 transition-colors"
                    style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="text-sm font-semibold" style={{ color: "var(--text-100)" }}>
                          {a.patient.firstName} {a.patient.lastName}{" "}
                          <span style={{ color: "var(--text-300)", fontWeight: 400 }} className="hidden sm:inline">·</span>{" "}
                          <span className="hidden sm:inline" style={{ color: "var(--text-300)" }}>{a.patient.email}</span>
                        </div>
                        <div className="mt-1.5 text-xs flex items-center gap-1.5" style={{ color: "var(--text-300)" }}>
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                          {new Date(a.slot.startTime).toLocaleString()} – {new Date(a.slot.endTime).toLocaleTimeString()}
                        </div>
                        {a.notes && <p className="mt-2 text-xs" style={{ color: "var(--text-300)" }}>Notes: {a.notes}</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className="rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
                          style={{ background: styles.bg, color: styles.color }}
                        >
                          {a.status}
                        </span>
                        {a.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => setStatus(a.id, "CONFIRMED")}
                              className="rounded-[var(--radius-md)] px-3.5 py-1.5 text-xs font-semibold text-white transition-all"
                              style={{
                                background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
                                boxShadow: "var(--shadow-button)",
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setStatus(a.id, "REJECTED")}
                              className="rounded-[var(--radius-md)] border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold transition-all"
                              style={{ color: "#7c2d12" }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(124,45,18,0.06)"; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {a.status === "CONFIRMED" && (
                          <button
                            onClick={() => setStatus(a.id, "COMPLETED")}
                            className="rounded-[var(--radius-md)] border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold transition-all"
                            style={{ color: "var(--text-200)" }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-100)"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                          >
                            Mark completed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
