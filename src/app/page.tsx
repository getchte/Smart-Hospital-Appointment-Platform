"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import type { DoctorListItem, Specialty } from "@/lib/api-types";
import { apiRequest } from "@/lib/api-client";

function SkeletonCard() {
  return (
    <div
      className="rounded-[var(--radius-lg)] animate-pulse"
      style={{
        background: "var(--surface-100)",
        boxShadow: "var(--shadow-card)",
        padding: "1.5rem",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="h-4 w-40 rounded" style={{ background: "var(--surface-200)" }} />
          <div className="mt-2 h-3 w-24 rounded" style={{ background: "var(--surface-200)" }} />
        </div>
        <div className="h-5 w-14 rounded-full" style={{ background: "var(--surface-200)" }} />
      </div>
      <div className="mt-4 h-3 w-full rounded" style={{ background: "var(--surface-200)" }} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="h-12 rounded-md" style={{ background: "var(--surface-200)" }} />
        <div className="h-12 rounded-md" style={{ background: "var(--surface-200)" }} />
      </div>
    </div>
  );
}

export default function HomePage() {
  const { loading, isAuthed } = useAuth();
  const router = useRouter();

  const [q, setQ] = useState("");
  const [specialtyId, setSpecialtyId] = useState<string>("");
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [doctors, setDoctors] = useState<DoctorListItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !isAuthed) {
      router.replace("/login");
    }
  }, [loading, isAuthed, router]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", "12");
    if (q.trim()) params.set("q", q.trim());
    if (specialtyId) params.set("specialtyId", specialtyId);
    return params.toString();
  }, [q, specialtyId]);

  useEffect(() => {
    let cancelled = false;
    setLoadingData(true);
    setError(null);

    Promise.all([
      apiRequest<{ items: Specialty[] }>("/specialties", { method: "GET" }),
      apiRequest<{ items: DoctorListItem[]; page: number; limit: number; total: number }>(`/doctors?${queryString}`, {
        method: "GET",
      }),
    ])
      .then(([sp, docs]) => {
        if (cancelled) return;
        setSpecialties(sp.data.items);
        setDoctors(docs.data.items);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e?.message ? String(e.message) : "Failed to load doctors");
      })
      .finally(() => {
        if (cancelled) return;
        setLoadingData(false);
      });

    return () => { cancelled = true; };
  }, [queryString]);

  if (loading || !isAuthed) {
    return null;
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 lg:px-8 py-10 lg:py-14">
      {/* ── Page header ── */}
      <div className="mb-8">
        <h1
          className="text-3xl sm:text-4xl font-semibold tracking-tight"
          style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
        >
          Find a doctor
        </h1>
        <p className="mt-2 text-[15px]" style={{ color: "var(--text-300)" }}>
          Browse trusted specialists, compare profiles, and book your slot in seconds.
        </p>
      </div>

      {/* ── Search bar ── */}
      <div
        className="flex flex-col gap-3 sm:flex-row sm:items-end rounded-[var(--radius-lg)] p-5 mb-8"
        style={{
          background: "var(--surface-100)",
          boxShadow: "var(--shadow-card)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex-1">
          <label className="block text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--text-300)" }}>
            Search
          </label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name or specialty…"
            className="mt-1.5 w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors
                       bg-[var(--surface-50)]"
            style={{
              border: "1px solid var(--border)",
              color: "var(--text-100)",
            }}
          />
        </div>
        <div className="sm:w-64">
          <label className="block text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--text-300)" }}>
            Specialty
          </label>
          <select
            value={specialtyId}
            onChange={(e) => setSpecialtyId(e.target.value)}
            className="mt-1.5 w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors
                       appearance-none bg-[var(--surface-50)]"
            style={{
              border: "1px solid var(--border)",
              color: "var(--text-100)",
            }}
          >
            <option value="">All specialties</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div
          className="mb-6 rounded-[var(--radius-md)] px-4 py-3 text-sm"
          style={{
            background: "rgba(180,50,30,0.07)",
            border: "1px solid rgba(180,50,30,0.16)",
            color: "var(--text-200)",
          }}
        >
          {error}
        </div>
      )}

      {/* ── Doctor cards ── */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loadingData
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          : doctors.map((d, idx) => (
              <article
                key={d.id}
                className="group rounded-[var(--radius-lg)] overflow-hidden transition-all duration-200 hover:-translate-y-[2px]"
                style={{
                  background: "var(--surface-50)",
                  boxShadow: "var(--shadow-card)",
                  border: "1px solid var(--border-subtle)",
                  animationDelay: `${idx * 40}ms`,
                }}
              >
                <div className="p-6">
                  {/* Top row: name + badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold tracking-tight" style={{ color: "var(--text-100)" }}>
                        Dr. {d.user.firstName} {d.user.lastName}
                      </h2>
                      <p className="mt-0.5 text-sm" style={{ color: "var(--text-300)" }}>{d.specialty.name}</p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold flex items-center gap-1"
                      style={{
                        background: "var(--surface-100)",
                        border: "1px solid var(--border-subtle)",
                        color: "var(--text-200)",
                      }}
                    >
                      ★ <span>{d.rating.toFixed(1)}</span>
                    </span>
                  </div>

                  {d.clinicAddress && (
                    <p className="mt-3 text-sm flex items-start gap-1.5" style={{ color: "var(--text-300)" }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                      {d.clinicAddress}
                    </p>
                  )}

                  {/* Divider */}
                  <div className="my-4 h-px" style={{ background: "var(--border-subtle)" }} />

                  {/* Bottom row: fee + CTA */}
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <span className="text-xs" style={{ color: "var(--text-300)" }}>Consultation fee</span>
                      <div className="mt-0.5 text-sm font-semibold" style={{ color: "var(--text-100)" }}>
                        {d.consultationFee != null ? `$${d.consultationFee}` : "—"}
                      </div>
                      <div className="mt-0.5 text-xs" style={{ color: "var(--text-300)" }}>
                        {d.experienceYears} yrs experience
                      </div>
                    </div>
                    <Link
                      href={`/doctors/${d.id}`}
                      className="shrink-0 px-4 py-2 text-sm font-semibold text-white rounded-[var(--radius-md)]
                                 transition-all duration-150"
                      style={{
                        background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
                        boxShadow: "var(--shadow-button)",
                      }}
                    >
                      View &amp; Book
                    </Link>
                  </div>
                </div>
              </article>
            ))
        }
      </div>

      {!loadingData && doctors.length === 0 && !error && (
        <div
          className="mt-10 rounded-[var(--radius-lg)] px-6 py-12 text-center"
          style={{
            background: "var(--surface-100)",
            border: "1px solid var(--border-subtle)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <p className="text-base font-medium" style={{ color: "var(--text-200)" }}>No doctors found.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-300)" }}>Try adjusting your search or specialty filter.</p>
        </div>
      )}
    </main>
  );
}
