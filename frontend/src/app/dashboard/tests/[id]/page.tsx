"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { Clock } from "lucide-react";

type Question = {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c?: string;
  option_d?: string;
  marks: number;
};

type TestInfo = { id: string; title: string; duration_minutes: number };
type Attempt = { id: string; started_at: string };

export default function TakeTestPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [test, setTest] = useState<TestInfo | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [result, setResult] = useState<{ score: number; total_marks: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const submit = useCallback(async () => {
    const token = getToken();
    if (!token || !attempt) return;
    try {
      const payload = {
        answers: Object.entries(answers).map(([question_id, selected_option]) => ({ question_id, selected_option })),
      };
      const data = await api.post<{ attempt: { score: number }; total_marks: number }>(
        `/tests/attempts/${attempt.id}/submit`,
        payload,
        token
      );
      setResult({ score: data.attempt.score, total_marks: data.total_marks });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit test");
    }
  }, [attempt, answers]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    api
      .post<{ attempt: Attempt; test: TestInfo; questions: Question[] }>(`/tests/${params.id}/start`, {}, token)
      .then((data) => {
        setTest(data.test);
        setAttempt(data.attempt);
        setQuestions(data.questions);
        const elapsed = (Date.now() - new Date(data.attempt.started_at).getTime()) / 1000;
        setSecondsLeft(Math.max(0, data.test.duration_minutes * 60 - elapsed));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load test"))
      .finally(() => setLoading(false));
  }, [params.id, router]);

  useEffect(() => {
    if (secondsLeft === null || result) return;
    if (secondsLeft <= 0) {
      submit();
      return;
    }
    const timer = setInterval(() => setSecondsLeft((s) => (s !== null ? s - 1 : s)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, result, submit]);

  function selectOption(questionId: string, option: "A" | "B" | "C" | "D") {
    setAnswers((a) => ({ ...a, [questionId]: option }));
  }

  if (loading) return <section className="container-page py-20 text-text-muted">Loading test…</section>;
  if (error) return <section className="container-page py-20 text-red-600 text-sm">{error}</section>;

  if (result) {
    const passed = result.score >= 0 && result.total_marks > 0;
    return (
      <section className="container-page py-20 max-w-lg text-center">
        <h1 className="font-display text-3xl font-bold mb-4">Test submitted</h1>
        <p className="text-5xl font-extrabold brand-gradient-text mb-2">
          {result.score} / {result.total_marks}
        </p>
        <p className="text-text-muted mb-8">{passed ? "Great work — keep this momentum going." : "Review the topics and try the next mock test."}</p>
        <button
          onClick={() => router.push("/dashboard/tests")}
          className="text-sm font-semibold px-6 py-3 rounded-full text-white brand-gradient-bg"
        >
          Back to tests
        </button>
      </section>
    );
  }

  const minutes = secondsLeft !== null ? Math.floor(secondsLeft / 60) : 0;
  const seconds = secondsLeft !== null ? Math.floor(secondsLeft % 60) : 0;

  return (
    <section className="container-page py-12 max-w-2xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-2xl font-bold">{test?.title}</h1>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
          <Clock size={16} /> {minutes}:{seconds.toString().padStart(2, "0")}
        </span>
      </div>

      <div className="space-y-8">
        {questions.map((q, idx) => (
          <div key={q.id} className="rounded-2xl border border-border-subtle p-5">
            <p className="font-medium mb-4">{idx + 1}. {q.question_text}</p>
            <div className="space-y-2">
              {([
                ["A", q.option_a],
                ["B", q.option_b],
                ["C", q.option_c],
                ["D", q.option_d],
              ] as const)
                .filter(([, text]) => text)
                .map(([key, text]) => (
                  <label
                    key={key}
                    className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                      answers[q.id] === key ? "border-brand-blue bg-brand-blue/5" : "border-border-subtle"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === key}
                      onChange={() => selectOption(q.id, key)}
                      className="accent-brand-blue"
                    />
                    {text}
                  </label>
                ))}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={submit}
        className="mt-8 w-full text-sm font-semibold px-6 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90"
      >
        Submit test
      </button>
    </section>
  );
}
