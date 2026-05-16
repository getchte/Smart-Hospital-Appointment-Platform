"use client";

import { ApiClientError } from "@/lib/api-client";
import { useAuth } from "@/components/auth-context";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthed, user } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthed || !user) return;
    router.replace(user.role === "PATIENT" ? "/appointments" : user.role === "DOCTOR" ? "/doctor" : "/admin");
  }, [isAuthed, router, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const u = await login(email.trim(), password);
      router.replace(u.role === "PATIENT" ? "/appointments" : u.role === "DOCTOR" ? "/doctor" : "/admin");
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-16 lg:py-24">
      {/* Brand */}
      <div className="mb-8 flex justify-center">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-bold tracking-wider"
            style={{
              background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
              boxShadow: "var(--shadow-button)",
            }}
          >
            AB
          </div>
          <span
            className="text-xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Appointment<span style={{ color: "var(--accent-dark)" }}>Booking</span>
          </span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-7 text-center">
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
          >
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: "var(--text-300)" }}>
            Sign in with your email and password.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-[var(--radius-lg)] p-7"
          style={{
            background: "var(--surface-50)",
            boxShadow: "var(--shadow-raised)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {error && (
            <div
              className="mb-5 rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm"
              style={{
                background: "rgba(180,50,30,0.07)",
                border: "1px solid rgba(180,50,30,0.18)",
                color: "var(--text-200)",
              }}
            >
              {error}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Email address
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Password
              </label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-7 w-full rounded-[var(--radius-md)] py-2.75 text-sm font-semibold text-white transition-all duration-150 disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
              boxShadow: submitting ? "none" : "var(--shadow-button)",
            }}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>

          <p className="mt-5 text-center text-sm" style={{ color: "var(--text-300)" }}>
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold underline underline-offset-2" style={{ color: "var(--accent)" }}>
              Create one
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
