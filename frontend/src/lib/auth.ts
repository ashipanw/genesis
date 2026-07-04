"use client";

export type AuthUser = {
  id: string;
  full_name: string;
  email: string;
  role: "student" | "admin" | "faculty";
};

const TOKEN_KEY = "genesis_token";
const USER_KEY = "genesis_user";

// Fired whenever the session changes, so already-mounted components
// (e.g. the Navbar, which persists across client-side navigations in the
// App Router) can re-read auth state instead of staying stuck on whatever
// they saw at first mount.
export const AUTH_CHANGE_EVENT = "genesis-auth-change";

function notifyAuthChange() {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function saveSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  notifyAuthChange();
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  notifyAuthChange();
}
