"use client";

import { useAuth } from "@/components/auth-context";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import type { AdminUser, Analytics, Role } from "@/lib/api-types";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const STATUS_STYLES = {
  PENDING: { bg: "rgba(180,83,9,0.09)", color: "#b45309" },
  CONFIRMED: { bg: "rgba(6,95,70,0.09)", color: "#065f46" },
  CANCELLED: { bg: "rgba(153,27,27,0.09)", color: "#991b1b" },
  COMPLETED: { bg: "rgba(100,100,100,0.09)", color: "var(--text-300)" },
  REJECTED: { bg: "rgba(124,45,18,0.09)", color: "#7c2d12" },
};
type AStyles = typeof STATUS_STYLES;
const sFun = (s: string) => (STATUS_STYLES as any)[s] ?? STATUS_STYLES.PENDING;

export default function AdminDashboardPage() {
  const { token, user } = useAuth();

  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [role, setRole] = useState<"" | Role>("");

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", "50");
    if (q.trim()) params.set("q", q.trim());
    if (role) params.set("role", role);
    return params.toString();
  }, [q, role]);

  async function load() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [a, u] = await Promise.all([
        apiRequest<Analytics>("/admin/analytics", { method: "GET", token }),
        apiRequest<{ items: AdminUser[]; page: number; limit: number; total: number }>(`/admin/users?${queryString}`, {
          method: "GET",
          token,
        }),
      ]);
      setAnalytics(a.data);
      setUsers(u.data.items);
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(u: AdminUser) {
    if (!token) return;
    setError(null);
    try {
      const res = await apiRequest<{ id: string; isActive: boolean }>(`/admin/users/${u.id}/suspend`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, isActive: res.data.isActive } : x)));
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Failed to update user");
    }
  }

  useEffect(() => {
    if (!token || user?.role !== "ADMIN") return;
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, token, user?.role]);

  /* ── Access denied ── */
  if (!token) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center">
        <div
          className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: "var(--surface-100)", border: "1px solid var(--border-subtle)" }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-300)" strokeWidth="1.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-100)" }}>Admin dashboard</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-300)" }}>
          <Link href="/login" className="font-semibold underline underline-offset-2" style={{ color: "var(--accent)" }}>
            Log in
          </Link>{" "}
          as an admin to manage users and view analytics.
        </p>
      </main>
    );
  }

  if (user?.role !== "ADMIN") {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-100)" }}>Admin dashboard</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-300)" }}>This page is for admin accounts.</p>
      </main>
    );
  }

  /* ── Main admin layout ── */
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
          >
            Admin dashboard
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-300)" }}>Analytics and user management.</p>
        </div>
        <button
          onClick={load}
          className="self-start rounded-[var(--radius-md)] border border-[var(--border)] px-3.5 py-2 text-xs font-semibold transition-colors"
          style={{ color: "var(--text-200)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-100)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div
          className="mt-6 rounded-[var(--radius-md)] px-4 py-3 text-sm"
          style={{
            background: "rgba(180,50,30,0.07)",
            border: "1px solid rgba(180,50,30,0.18)",
            color: "var(--text-200)",
          }}
        >
          {error}
        </div>
      )}

      {/* ── Stats strip ── */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Registered users", value: analytics?.users ?? "—", icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          )},
          { label: "Doctors", value: analytics?.doctors ?? "—", icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
          )},
          { label: "Appointments by status", value: null, icon: null, isChart: true },
        ].map((card, i) => (
          <div
            key={card.label}
            className="rounded-[var(--radius-lg)] px-6 py-5"
            style={{
              background: "var(--surface-50)",
              boxShadow: "var(--shadow-card)",
              border: "1px solid var(--border-subtle)",
              animationDelay: `${i * 50}ms`,
            }}
          >
            <div className="flex items-center gap-2">
              {card.icon}
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-300)" }}>{card.label}</span>
            </div>
            {card.isChart ? (
              <div className="mt-3 space-y-1 text-xs">
                {(analytics?.apptsByStatus || []).map((x) => {
                  const s = sFun(x.status);
                  return (
                    <div key={x.status} className="flex items-center justify-between">
                      <span className="font-medium" style={{ color: s.color }}>{x.status}</span>
                      <span style={{ color: "var(--text-300)" }}>{x._count.status}</span>
                    </div>
                  );
                })}
                {!analytics?.apptsByStatus?.length && (
                  <div className="text-xs" style={{ color: "var(--text-300)" }}>—</div>
                )}
              </div>
            ) : (
              <div className="mt-2 text-2.5xl font-semibold tracking-tight" style={{ color: "var(--text-100)" }}>{card.value}</div>
            )}
          </div>
        ))}
      </section>

      {/* ── Users table card ── */}
      <section
        className="mt-6 rounded-[var(--radius-lg)] overflow-hidden"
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-100)" }}>Users</h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--text-300)" }}>Suspend or unsuspend accounts.</p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-300)" }}>
                  Search email
                </label>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="mt-1 w-full sm:w-56 rounded-[var(--radius-md)] px-3.5 py-2 text-sm outline-none"
                  style={{
                    background: "var(--surface-100)",
                    border: "1px solid var(--border)",
                    color: "var(--text-100)",
                  }}
                  placeholder="user@example.com"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-300)" }}>
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="mt-1 w-full sm:w-40 rounded-[var(--radius-md)] px-3.5 py-2 text-sm outline-none appearance-none"
                  style={{
                    background: "var(--surface-100)",
                    border: "1px solid var(--border)",
                    color: "var(--text-100)",
                  }}
                >
                  <option value="">All roles</option>
                  <option value="PATIENT">Patient</option>
                  <option value="DOCTOR">Doctor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-8">
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 rounded-[var(--radius-md)] animate-pulse" style={{ background: "var(--surface-100)" }} />
              ))}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  {["Name", "Email", "Role", "Status", "Created", ""].map((h) => (
                    <th key={h} className="py-3 pr-4 text-left text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-300)" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderBottom: "1px solid var(--border-subtle)" }} className="transition-colors hover:bg-[var(--surface-100)]/50">
                    <td className="py-3.5 pr-4 font-medium text-sm" style={{ color: "var(--text-100)" }}>
                      {u.firstName} {u.lastName}
                    </td>
                    <td className="py-3.5 pr-4 text-sm truncate max-w-[200px]" style={{ color: "var(--text-300)" }}>
                      {u.email}
                    </td>
                    <td className="py-3.5 pr-4 text-xs font-medium" style={{ color: "var(--text-200)" }}>
                      {u.role}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize"
                        style={{
                          background: u.isActive ? "rgba(34,120,70,0.08)" : "rgba(100,100,100,0.08)",
                          color: u.isActive ? "#065f46" : "var(--text-300)",
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: u.isActive ? "#065f46" : "var(--text-300)" }}
                        />
                        {u.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-sm" style={{ color: "var(--text-300)" }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pr-4 text-right">
                      <button
                        onClick={() => toggleActive(u)}
                        className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold transition-all"
                        style={{
                          color: u.isActive ? "#7c2d12" : "#065f46",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = u.isActive ? "rgba(124,45,18,0.06)" : "rgba(6,95,70,0.06)";
                        }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                      >
                        {u.isActive ? "Suspend" : "Unsuspend"}
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm" style={{ color: "var(--text-300)" }}>
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
