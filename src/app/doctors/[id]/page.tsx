"use client";

import { useAuth } from "@/components/auth-context";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { AvailabilitySlot, DoctorListItem } from "@/lib/api-types";

export default function DoctorDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const doctorId = params?.id;

  const { token, user } = useAuth();

  const [doctor, setDoctor] = useState<DoctorListItem | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canBook = Boolean(token && user?.role === "PATIENT");
  const selectedSlot = useMemo(() => slots.find((s) => s.id === selectedSlotId) || null, [selectedSlotId, slots]);

  useEffect(() => {
    if (!doctorId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSuccess(null);

    Promise.all([
      apiRequest<DoctorListItem>(`/doctors/${doctorId}`, { method: "GET" }),
      apiRequest<{ items: AvailabilitySlot[] }>(`/doctors/${doctorId}/availability`, { method: "GET" }),
    ])
      .then(([d, a]) => {
        if (cancelled) return;
        setDoctor(d.data);
        setSlots(a.data.items);
        setSelectedSlotId(a.data.items[0]?.id || "");
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e?.message ? String(e.message) : "Failed to load doctor");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [doctorId]);

  async function bookAppointment() {
    if (!selectedSlotId) return;
    if (!token) { router.push(`/login`); return; }
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await apiRequest("/appointments", {
        method: "POST",
        token,
        body: JSON.stringify({ slotId: selectedSlotId, notes: notes.trim() ? notes.trim() : undefined }),
      });
      setSuccess("Appointment booked.");
      setTimeout(() => router.push("/appointments"), 1200);
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Booking failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="animate-pulse space-y-5">
          <div className="h-8 w-72 rounded" style={{ background: "var(--surface-200)" }} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div className="h-4 w-full rounded" style={{ background: "var(--surface-100)" }} />
              <div className="h-4 w-3/4 rounded" style={{ background: "var(--surface-100)" }} />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 rounded-[var(--radius-md)]" style={{ background: "var(--surface-100)" }} />
                <div className="h-20 rounded-[var(--radius-md)]" style={{ background: "var(--surface-100)" }} />
              </div>
            </div>
            <div className="h-64 rounded-[var(--radius-lg)]" style={{ background: "var(--surface-100)" }} />
          </div>
        </div>
      </main>
    );
  }

  if (error || !doctor) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-10">
        <div
          className="rounded-[var(--radius-lg)] px-6 py-10 text-center"
          style={{
            background: "var(--surface-100)",
            border: "1px solid var(--border-subtle)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <p className="text-base font-medium" style={{ color: "var(--text-200)" }}>{error || "Doctor not found."}</p>
          <Link href="/" className="mt-3 inline-block text-sm font-semiboldunderline underline-offset-2" style={{ color: "var(--accent)" }}>
            ← Back to doctors
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      {/* ── Back link ── */}
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
        style={{ color: "var(--text-300)" }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        All doctors
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ─── Profile ─── */}
        <section className="lg:col-span-2">
          <div
            className="rounded-[var(--radius-lg)] overflow-hidden"
            style={{
              background: "var(--surface-50)",
              boxShadow: "var(--shadow-raised)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {/* ── Masthead strip ── */}
            <div
              className="h-28 sm:h-36"
              style={{
                background: "linear-gradient(135deg, var(--accent-light) 0%, var(--accent) 60%, var(--accent-dark) 100%)",
              }}
            />

            <div className="px-7 pb-7 -mt-10">
              <div className="flex items-end gap-5">
                <div
                  className="w-20 h-20 rounded-[var(--radius-lg)] flex items-center justify-center text-white text-2xl font-bold shrink-0"
                  style={{
                    background: "var(--accent-dark)",
                    boxShadow: "var(--shadow-raised)",
                    border: "3px solid var(--surface-50)",
                  }}
                >
                  {doctor.user.firstName[0]}
                </div>
                <div className="pb-1">
                  <h1
                    className="text-2xl font-semibold tracking-tight"
                    style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
                  >
                    Dr. {doctor.user.firstName} {doctor.user.lastName}
                  </h1>
                  <p className="mt-0.5 text-sm" style={{ color: "var(--text-300)" }}>{doctor.specialty.name}</p>
                </div>
                <span
                  className="ml-auto mb-1 rounded-full px-3 py-1 text-xs font-semibold flex items-center gap-1"
                  style={{
                    background: "var(--surface-100)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-200)",
                  }}
                >
                  ★ {doctor.rating.toFixed(1)}
                </span>
              </div>

              {doctor.bio && (
                <p className="mt-5 text-sm leading-relaxed" style={{ color: "var(--text-200)" }}>{doctor.bio}</p>
              )}

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                  className="rounded-[var(--radius-md)] px-4 py-3.5"
                  style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-300)" }}>
                    Experience
                  </div>
                  <div className="mt-1 text-base font-semibold" style={{ color: "var(--text-100)" }}>
                    {doctor.experienceYears} yrs
                  </div>
                </div>
                <div
                  className="rounded-[var(--radius-md)] px-4 py-3.5"
                  style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-300)" }}>
                    Consultation fee
                  </div>
                  <div className="mt-1 text-base font-semibold" style={{ color: "var(--text-100)" }}>
                    {doctor.consultationFee != null ? doctor.consultationFee : "—"}
                  </div>
                </div>
              </div>

              {doctor.clinicAddress && (
                <p className="mt-4 text-sm flex items-center gap-1.5" style={{ color: "var(--text-300)" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {doctor.clinicAddress}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ─── Booking sidebar ─── */}
        <aside className="lg:col-span-1">
          <div
            className="rounded-[var(--radius-lg)] overflow-hidden"
            style={{
              background: "var(--surface-50)",
              boxShadow: "var(--shadow-raised)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div
              className="px-6 py-4"
              style={{
                background: "color-mix(in oklab, var(--surface-100) 100%, transparent)",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-100)" }}>Book an appointment</h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--text-300)" }}>Choose an available slot below.</p>
            </div>

            <div className="px-6 py-5">
              {!canBook ? (
                <div
                  className="rounded-[var(--radius-md)] px-3.5 py-3 text-sm"
                  style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)", color: "var(--text-200)" }}
                >
                  {token ? (
                    <span>Booking is available for <strong>patients</strong> only.</span>
                  ) : (
                    <span>
                      <Link href="/login" className="font-semibold underline underline-offset-2" style={{ color: "var(--accent)" }}>
                        Log in
                      </Link>{" "}
                      as a patient to book.
                    </span>
                  )}
                </div>
              ) : null}

              {success && (
                <div
                  className="mb-4 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm"
                  style={{
                    background: "rgba(34,120,70,0.07)",
                    border: "1px solid rgba(34,120,70,0.18)",
                    color: "var(--text-200)",
                  }}
                >
                  {success}
                </div>
              )}
              {error && (
                <div
                  className="mb-4 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm"
                  style={{
                    background: "rgba(180,50,30,0.07)",
                    border: "1px solid rgba(180,50,30,0.18)",
                    color: "var(--text-200)",
                  }}
                >
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                    Available slots
                  </label>
                  <select
                    value={selectedSlotId}
                    onChange={(e) => setSelectedSlotId(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors appearance-none"
                    style={{
                      background: "var(--surface-100)",
                      border: "1px solid var(--border)",
                      color: "var(--text-100)",
                    }}
                  >
                    {slots.length === 0 ? (
                      <option value="">No slots available</option>
                    ) : (
                      slots.map((s) => (
                        <option key={s.id} value={s.id}>
                          {new Date(s.startTime).toLocaleString()} – {new Date(s.endTime).toLocaleTimeString()}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                    Notes <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: "0" }}>(optional)</span>
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="w-full resize-none rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      background: "var(--surface-100)",
                      border: "1px solid var(--border)",
                      color: "var(--text-100)",
                    }}
                    placeholder="Reason for visit…"
                  />
                </div>
              </div>

              <button
                onClick={bookAppointment}
                disabled={!canBook || submitting || !selectedSlotId}
                className="mt-5 w-full rounded-[var(--radius-md)] py-2.75 text-sm font-semibold text-white transition-all disabled:opacity-50"
                style={{
                  background: !canBook || !selectedSlotId
                    ? "var(--surface-300)"
                    : "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
                  boxShadow: canBook && selectedSlotId ? "var(--shadow-button)" : "none",
                }}
              >
                {submitting ? "Booking…" : selectedSlot ? "Book slot" : "Select a slot"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
