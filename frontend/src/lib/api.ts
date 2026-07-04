const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

type FetchOptions = RequestInit & { token?: string };

async function request<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // An authenticated request that comes back 401 means the token is
    // expired/invalid server-side — clear the stale local session instead
    // of leaving the UI in a half-logged-in state, and send the person back
    // to login. Dynamic import avoids a circular dependency with auth.ts.
    if (res.status === 401 && token && typeof window !== "undefined") {
      const { clearSession } = await import("./auth");
      clearSession();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, token?: string) => request<T>(path, { method: "GET", token }),
  post: <T>(path: string, body?: unknown, token?: string) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body), token }),
  put: <T>(path: string, body?: unknown, token?: string) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body), token }),
  del: <T>(path: string, token?: string) => request<T>(path, { method: "DELETE", token }),
};

export type Course = {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  description?: string;
  thumbnail_url?: string;
  category: string;
  duration_weeks: number;
  price: number;
  level: "beginner" | "intermediate" | "advanced";
};

export type Testimonial = {
  id: string;
  student_name: string;
  student_photo_url?: string;
  course_name: string;
  rating: number;
  content: string;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  cover_image_url?: string;
  created_at: string;
};

export type CurrentAffair = {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  cover_image_url?: string;
  category: string;
  is_featured: boolean;
  published_at: string;
};

export type Topper = {
  id: string;
  student_name: string;
  photo_url?: string;
  exam_name: string;
  rank?: string;
  year?: number;
  quote?: string;
  course_name?: string;
  is_featured: boolean;
};

export type ResourceItem = {
  id: string;
  title: string;
  description?: string;
  file_url: string;
  thumbnail_url?: string;
  resource_type: "pdf" | "doc" | "video" | "link";
  category?: string;
  download_count: number;
};

export type Faculty = {
  id: string;
  full_name: string;
  avatar_url?: string;
  designation?: string;
  bio?: string;
  subjects?: string[];
  years_experience?: number;
};

export type EventItem = {
  id: string;
  title: string;
  description?: string;
  cover_image_url?: string;
  event_date: string;
  location?: string;
};
