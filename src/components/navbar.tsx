"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-context";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      className={`
        relative px-3 py-2 text-sm font-medium rounded-md transition-colors duration-150
        ${active
          ? "text-[var(--accent-dark)]"
          : "text-[var(--text-300)] hover:text-[var(--text-100)] hover:bg-[var(--surface-200)]/60"
        }
      `}
    >
      {children}
      {active && (
        <span className="absolute inset-x-2 -bottom-[3px] h-[2px] rounded-full bg-[var(--accent)]" />
      )}
    </Link>
  );
}

export function Navbar() {
  const { user, isAuthed, loading, logout } = useAuth();

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-xl"
      style={{
        background: "color-mix(in oklab, var(--surface-50) 85%, transparent)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center text-white text-[11px] font-bold tracking-wider transition-transform group-hover:scale-105"
              style={{
                background: "linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)",
                boxShadow: "var(--shadow-button)",
              }}
            >
              AB
            </div>
            <span
              className="text-sm font-semibold tracking-tight"
              style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.01em" }}
            >
              Appointment<span style={{ color: "var(--accent-dark)" }}>Booking</span>
            </span>
          </Link>

          {!loading && isAuthed && (
            <nav className="hidden items-center gap-0.5 sm:flex">
              <span className="px-2 text-[10px] uppercase tracking-[0.1em] font-semibold text-[var(--surface-500)]">
                {user!.role === "PATIENT" ? "Patient" : user!.role === "DOCTOR" ? "Doctor" : "Admin"}
              </span>
              {user!.role === "PATIENT" && (
                <>
                  <NavLink href="/">Doctors</NavLink>
                  <NavLink href="/appointments">Appointments</NavLink>
                </>
              )}
              {user!.role === "DOCTOR" && <NavLink href="/doctor">Dashboard</NavLink>}
              {user!.role === "ADMIN" && <NavLink href="/admin">Dashboard</NavLink>}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isAuthed ? (
            <>
              <Link
                href="/login"
                className="px-3.5 py-1.5 text-sm font-medium text-[var(--text-300)] hover:text-[var(--text-100)] transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="px-4 py-1.5 text-sm font-semibold text-white bg-[var(--accent)] rounded-md
                           hover:bg-[var(--accent-dark)] transition-colors shadow-[var(--shadow-button)]"
              >
                Register
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-sm text-[var(--text-300)] hidden sm:inline">
                {user!.firstName} {user!.lastName}
              </span>
              <button
                onClick={logout}
                className="px-3 py-1.5 text-sm font-medium text-[var(--text-300)] border border-[var(--border)]
                           rounded-md hover:bg-[var(--surface-100)] hover:text-[var(--text-200)] transition-all"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      {!loading && isAuthed && (
        <nav className="mx-auto flex max-w-7xl items-center gap-0.5 overflow-x-auto px-6 pb-2.5 sm:hidden">
          {user!.role === "PATIENT" && (
            <>
              <NavLink href="/">Doctors</NavLink>
              <NavLink href="/appointments">Appointments</NavLink>
            </>
          )}
          {user!.role === "DOCTOR" && <NavLink href="/doctor">Dashboard</NavLink>}
          {user!.role === "ADMIN" && <NavLink href="/admin">Dashboard</NavLink>}
        </nav>
      )}
    </header>
  );
}
