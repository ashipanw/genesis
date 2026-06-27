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
