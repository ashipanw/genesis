"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { getUser, clearSession, AUTH_CHANGE_EVENT, type AuthUser } from "@/lib/auth";

const links = [
  { href: "/courses", label: "Courses" },
  { href: "/current-affairs", label: "Current Affairs" },
  { href: "/dashboard/tests", label: "Test Series" },
  { href: "/results", label: "Results" },
  { href: "/resources", label: "Resources" },
  { href: "/about", label: "About Us" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const refreshUser = useCallback(() => setUser(getUser()), []);

  useEffect(() => {
    refreshUser();
    // Same-tab updates (login/logout dispatch this from lib/auth.ts)
    window.addEventListener(AUTH_CHANGE_EVENT, refreshUser);
    // Cross-tab updates (logging out in another tab, etc.)
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, [refreshUser]);

  // Belt-and-suspenders: also re-check on every route change.
  useEffect(() => {
    refreshUser();
  }, [pathname, refreshUser]);

  function handleLogout() {
    clearSession();
    setOpen(false);
    router.push("/login");
  }

  const dashboardHref = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-50 border-b border-border-subtle bg-white/95 backdrop-blur-md">
      <div className="shell-page">
        <nav className="relative flex items-center justify-between" style={{ height: "88px" }}>
          {/* Logo — left */}
          <Link href="/" className="font-display text-2xl font-bold shrink-0">
            Genesis<span className="accent-text">.</span>
          </Link>

          {/* Navigation — center */}
          <div className="hidden lg:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[15px] font-medium text-foreground/80 hover:text-foreground transition-colors whitespace-nowrap"
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* Auth actions — right */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full hover:bg-surface-muted transition-colors"
                >
                  <LayoutDashboard size={16} />
                  {user.full_name.split(" ")[0]}
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-sm font-semibold px-5 py-2.5 rounded-full text-white accent-bg hover:bg-brand-blue-dark transition-colors"
                >
                  <LogOut size={15} /> Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium px-4 py-2 rounded-full hover:bg-surface-muted transition-colors">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="text-sm font-semibold px-5 py-2.5 rounded-full text-white accent-bg hover:bg-brand-blue-dark transition-colors"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            aria-label={open ? "Close menu" : "Open menu"}
            className="lg:hidden p-2"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </nav>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border-subtle bg-white px-6 py-4 flex flex-col gap-4">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="text-sm font-medium">
              {l.label}
            </Link>
          ))}
          <div className="flex gap-3 pt-2">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center text-sm font-medium px-4 py-2 rounded-full border border-border-subtle"
                >
                  {user.full_name.split(" ")[0]}
                </Link>
                <button onClick={handleLogout} className="flex-1 text-center text-sm font-semibold px-4 py-2 rounded-full text-white accent-bg">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="flex-1 text-center text-sm font-medium px-4 py-2 rounded-full border border-border-subtle">
                  Log in
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="flex-1 text-center text-sm font-semibold px-4 py-2 rounded-full text-white accent-bg">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
