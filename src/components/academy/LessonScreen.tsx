"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { findLesson, neighbours, type LessonRef } from "@/lib/academy/curriculum";
import { LESSONS, isWritten } from "@/lib/academy/lessons";
import { markLessonDone, useLessonsDone } from "@/lib/academy/progress";
import type { QuizQuestion } from "@/lib/academy/types";

const STEPS = [
  { id: "learn", label: "Learn the idea" },
  { id: "example", label: "See it" },
  { id: "check", label: "Quick check" },
  { id: "live", label: "Spot it live" },
];

export function LessonScreen({ lessonId }: { lessonId: string }) {
  const ref = findLesson(lessonId);
  const done = useLessonsDone();
  if (!ref) return <NotFound />;
  const content = LESSONS[lessonId];
  const { prev, next } = neighbours(lessonId);
  const isDone = !!done?.includes(lessonId);
  const levelDone = ref.level.lessons.filter((_, i) => done?.includes(`${ref.level.n}-${i + 1}`)).length;

  return (
    <>
      <header className="flex flex-col gap-3.5">
        <div className="text-[13px] text-body">
          <Link href="/academy">Academy</Link> · Level {ref.level.n}: {ref.level.name} · Lesson {ref.position} of {ref.level.lessons.length}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 flex-[1_1_420px]">
            <h1 className="font-display text-[30px] font-bold leading-tight">{ref.title}</h1>
            {content && <p className="mt-1.5 max-w-3xl text-[15px] text-body">{content.idea}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {isDone ? <span className="chip chip-up">Done ✓</span> : <span className="chip chip-flat">Not done yet</span>}
            <span className="chip chip-flat">About 8 minutes</span>
          </div>
        </div>
        {content && (
          <ol className="flex flex-wrap gap-2">
            {STEPS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex items-center gap-2 rounded-full border border-line bg-card py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold text-body hover:bg-accent-tint">
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-flat-tint text-xs font-bold text-flat">{i + 1}</span>
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        )}
      </header>

      {!content ? (
        <NotWritten lesson={ref} />
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[3_1_560px] flex-col gap-6">
            <section id="learn" className="card flex scroll-mt-6 flex-col gap-4 p-6">
              <StepLabel n={1} text="Learn the idea" />
              {content.learn}
            </section>

            <section id="example" className="card flex scroll-mt-6 flex-col gap-4 p-6">
              <StepLabel n={2} text={content.example.title} />
              {content.example.body}
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">
                {content.mistakes.map((m, i) => (
                  <div key={m} className="rounded-xl bg-warn-tint px-3.5 py-3 text-[13px] text-warn-deep">
                    <strong>Common mistake {i + 1}.</strong> {m}
                  </div>
                ))}
              </div>
            </section>

            <Quiz key={lessonId} lessonId={lessonId} questions={content.quiz} alreadyDone={isDone} />

            <section id="live" className="flex scroll-mt-6 flex-col gap-3 rounded-2xl bg-ink p-6 text-white">
              <span className="label !text-[#C9BCFF]">Step 4 · Spot it live</span>
              <h2 className="font-display text-xl font-bold leading-snug">Now find it yourself</h2>
              <p className="text-[#DCD8EE]">{content.live.text}</p>
              <Link href={content.live.href} className="btn self-start bg-white !text-accent-deep hover:bg-accent-tint">
                {content.live.cta}
              </Link>
            </section>

            <div className="flex flex-wrap justify-between gap-3">
              {prev ? (
                <Link href={`/academy/${prev.id}`} className="btn btn-secondary !border-line !text-ink">
                  Previous: {prev.title}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link href={`/academy/${next.id}`} className="btn btn-primary !text-white">
                  Next: {next.title}
                </Link>
              )}
            </div>
          </div>

          <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
            <section className="card flex flex-col gap-1 p-[18px]">
              <h2 className="mb-1 font-display text-[17px] font-bold">
                Level {ref.level.n} · {ref.level.name}
              </h2>
              <div className="mb-1 text-[12.5px] text-body">
                {done === null ? "Loading progress" : `${levelDone} of ${ref.level.lessons.length} lessons done`}
              </div>
              {ref.level.lessons.map((title, i) => {
                const id = `${ref.level.n}-${i + 1}`;
                const finished = !!done?.includes(id);
                const current = id === lessonId;
                return (
                  <Link
                    key={id}
                    href={`/academy/${id}`}
                    aria-current={current ? "page" : undefined}
                    className={`-mx-2 flex min-h-10 items-center gap-2.5 rounded-[10px] px-2 text-[13.5px] ${current ? "bg-accent-tint font-semibold text-accent-deep" : "text-body hover:bg-panel"}`}
                  >
                    <span
                      className={`flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full text-xs font-bold ${
                        finished ? "bg-up-tint text-up" : current ? "bg-accent text-white" : "bg-flat-tint text-flat"
                      }`}
                    >
                      {finished ? "✓" : i + 1}
                    </span>
                    {title}
                  </Link>
                );
              })}
            </section>

            <section className="card flex flex-col gap-2.5 p-[18px]">
              <h2 className="font-display text-[17px] font-bold">Words in this lesson</h2>
              {content.words.map((w) => (
                <div key={w.term}>
                  <div className="font-semibold">{w.term}</div>
                  <div className="text-[13px] text-body">{w.meaning}</div>
                </div>
              ))}
              <Link href="/tools" className="text-[13px] font-semibold">
                Full glossary
              </Link>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}

function StepLabel({ n, text }: { n: number; text: string }) {
  return (
    <div>
      <span className="label">Step {n}</span>
      <h2 className="mt-0.5 font-display text-xl font-bold">{text}</h2>
    </div>
  );
}

/**
 * A fixed, mixed-up order for one question's options, so the right answer is not
 * always in the same position. Same lesson and question always give the same order.
 */
export function optionOrder(lessonId: string, questionIndex: number, count: number): number[] {
  let seed = 2166136261;
  for (const ch of `${lessonId}#${questionIndex}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function Quiz({ lessonId, questions, alreadyDone }: { lessonId: string; questions: QuizQuestion[]; alreadyDone: boolean }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [saveFailed, setSaveFailed] = useState(false);
  const correct = picked.filter((p, i) => p === questions[i].answer).length;
  const allRight = correct === questions.length;

  useEffect(() => {
    if (!allRight || alreadyDone) return;
    let alive = true;
    void markLessonDone(lessonId).then((ok) => {
      if (alive && !ok) setSaveFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [allRight, alreadyDone, lessonId]);

  return (
    <section id="check" className="card flex scroll-mt-6 flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StepLabel n={3} text="Quick check" />
        <span className={`chip ${allRight ? "chip-up" : "chip-accent"}`}>
          {correct} of {questions.length} right
        </span>
      </div>
      {questions.map((q, qi) => {
        const choice = picked[qi];
        const right = choice === q.answer;
        return (
          <fieldset key={q.q} className="flex flex-col gap-2">
            <legend className="mb-2 text-[15px] font-semibold">
              {qi + 1}. {q.q}
            </legend>
            {optionOrder(lessonId, qi, q.options.length).map((oi) => {
              const opt = q.options[oi];
              const on = choice === oi;
              const tone = !on ? "border-line bg-card" : oi === q.answer ? "border-up bg-up-tint" : "border-[#C77700] bg-warn-tint";
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))}
                  className={`min-h-12 cursor-pointer rounded-xl border-2 px-3.5 py-2 text-left text-[14px] ${tone}`}
                >
                  {opt}
                </button>
              );
            })}
            {choice !== null && (
              <div role="status" className={`rounded-xl px-3.5 py-3 text-[13.5px] ${right ? "bg-up-tint text-up-deep" : "bg-warn-tint text-warn-deep"}`}>
                <strong>{right ? "Correct." : "Not quite."}</strong> {right ? q.why : "Read the question again and try another answer."}
              </div>
            )}
          </fieldset>
        );
      })}
      {allRight && (
        <div role="status" className="rounded-xl bg-up-tint px-3.5 py-3 text-[14px] text-up-deep">
          <strong>Lesson complete.</strong> {saveFailed ? "It could not be saved just now. Check that the portal is still running, then answer one question again." : "Your progress is saved on this computer."}
        </div>
      )}
    </section>
  );
}

function NotWritten({ lesson }: { lesson: LessonRef }) {
  const firstOpen = lesson.level.lessons.map((_, i) => `${lesson.level.n}-${i + 1}`).find(isWritten);
  return (
    <section className="card flex max-w-3xl flex-col gap-3 border-2 border-dashed border-[#D5D1E6] bg-transparent">
      <strong className="text-[15px]">This lesson is not written yet</strong>
      <p className="text-body">
        It is planned as lesson {lesson.position} of Level {lesson.level.n}. Lessons are being written level by level, starting from Level 1.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Link href="/academy" className="btn btn-primary !text-white">
          Back to the Academy
        </Link>
        {firstOpen && (
          <Link href={`/academy/${firstOpen}`} className="btn btn-secondary">
            Open a written lesson in this level
          </Link>
        )}
      </div>
    </section>
  );
}

function NotFound() {
  return (
    <section className="card flex max-w-3xl flex-col gap-3">
      <h1 className="font-display text-2xl font-bold">Lesson not found</h1>
      <p className="text-body">There is no lesson at this address.</p>
      <Link href="/academy" className="btn btn-primary self-start !text-white">
        Back to the Academy
      </Link>
    </section>
  );
}
