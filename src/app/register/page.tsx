"use client";

import { useAuth } from "@/components/auth-context";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import type { Role, Specialty } from "@/lib/api-types";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthed, user } = useAuth();

  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [loadingSpecialties, setLoadingSpecialties] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [role, setRole] = useState<Extract<Role, "PATIENT" | "DOCTOR">>("PATIENT");
  const [specialtyId, setSpecialtyId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthed || !user) return;
    router.replace(user.role === "PATIENT" ? "/appointments" : user.role === "DOCTOR" ? "/doctor" : "/admin");
  }, [isAuthed, router, user]);

  useEffect(() => {
    let cancelled = false;
    setLoadingSpecialties(true);
    apiRequest<{ items: Specialty[] }>("/specialties", { method: "GET" })
      .then((res) => {
        if (cancelled) return;
        setSpecialties(res.data.items);
      })
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        setLoadingSpecialties(false);
      });
    return () => { cancelled = true; };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const u = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        phoneNumber: phoneNumber.trim() ? phoneNumber.trim() : undefined,
        role,
        specialtyId: role === "DOCTOR" ? specialtyId : undefined,
      });
      router.replace(u.role === "PATIENT" ? "/appointments" : u.role === "DOCTOR" ? "/doctor" : "/admin");
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16 lg:py-24">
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

      <div className="mx-auto w-full">
        <div className="mb-7 text-center">
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)", color: "var(--text-100)" }}
          >
            Create an account
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: "var(--text-300)" }}>
            Patients can book appointments. Doctors can publish availability and manage theirs.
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

          {/* Name row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                First name
              </label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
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
                Last name
              </label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
              />
            </div>
          </div>

          {/* Email + Password */}
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Email address
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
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
                Password
              </label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                minLength={8}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Phone number <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: "0" }}>(optional)</span>
              </label>
              <input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
                placeholder="+254 700 000 000"
              />
            </div>
          </div>

          {/* Role + Specialty */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Account type
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors
                           appearance-none"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
              >
                <option value="PATIENT">Patient</option>
                <option value="DOCTOR">Doctor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] mb-1.5" style={{ color: "var(--text-300)" }}>
                Specialty
              </label>
              <select
                value={specialtyId}
                onChange={(e) => setSpecialtyId(e.target.value)}
                disabled={role !== "DOCTOR" || loadingSpecialties}
                required={role === "DOCTOR"}
                className="w-full rounded-[var(--radius-md)] px-3.5 py-2.5 text-sm outline-none transition-colors
                           appearance-none disabled:opacity-50"
                style={{
                  background: "var(--surface-100)",
                  border: "1px solid var(--border)",
                  color: "var(--text-100)",
                }}
              >
                <option value="">{loadingSpecialties ? "Loading…" : "Select a specialty"}</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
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
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>
      </div>
    </main>
  );
}
