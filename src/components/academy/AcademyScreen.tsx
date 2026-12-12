"use client";

import Link from "next/link";
import { ALL_LESSONS, LEVELS, TOTAL_LESSONS } from "@/lib/academy/curriculum";
import { isWritten } from "@/lib/academy/lessons";
import { useLessonsDone } from "@/lib/academy/progress";

const STEPS = [
  { title: "Learn the idea", text: "One idea, in plain words, with a labelled diagram." },
  { title: "See it", text: "The same idea on a chart or in a worked example." },
  { title: "Quick check", text: "Three questions. A wrong answer lets you try again." },
  { title: "Spot it live", text: "Go and find it yourself on the live chart." },
];

export function AcademyScreen() {
  const done = useLessonsDone();
  const doneCount = done ? done.filter((id) => ALL_LESSONS.some((l) => l.id === id)).length : 0;
  const writtenCount = ALL_LESSONS.filter((l) => isWritten(l.id)).length;
  const nextUp = ALL_LESSONS.find((l) => isWritten(l.id) && !done?.includes(l.id));
  const hours = Math.round(LEVELS.reduce((s, l) => s + l.minutes, 0) / 60);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-[1_1_420px]">
          <h1 className="font-display text-[28px] font-bold leading-tight">Academy</h1>
          <p className="mt-1 max-w-3xl text-body">
            Eight levels and {TOTAL_LESSONS} lessons, from your first candle to testing your own rules. {writtenCount} lessons are written so far; the rest are being written level by level.
          </p>
        </div>
        <div className="min-w-[200px] flex-[0_1_260px]">
          <div className="flex justify-between text-[13px]">
            <span className="font-semibold">Your progress</span>
            <span className="num text-body">{done === null ? "Loading" : `${doneCount} of ${TOTAL_LESSONS} lessons`}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-line-soft">
            <div className="h-2 rounded-full bg-accent" style={{ width: `${(doneCount / TOTAL_LESSONS) * 100}%` }} />
          </div>
          <div className="mt-1 text-[12.5px] text-body">About {hours} hours of lessons in total</div>
        </div>
      </header>

      {nextUp && (
        <section className="flex flex-wrap items-center gap-5 rounded-2xl bg-ink px-6 py-5 text-white">
          <div className="min-w-0 flex-[1_1_320px]">
            <span className="label !text-[#C9BCFF]">{doneCount === 0 ? "Start here" : "Continue where you stopped"}</span>
            <div className="mt-0.5 font-display text-xl font-semibold">
              Level {nextUp.level.n} · Lesson {nextUp.position}: {nextUp.title}
            </div>
            <div className="text-[13.5px] text-[#DCD8EE]">About 8 minutes · ends with a quick check and a live exercise</div>
          </div>
          <Link href={`/academy/${nextUp.id}`} className="btn min-h-[46px] bg-white px-[22px] font-bold !text-accent-deep hover:bg-accent-tint">
            {doneCount === 0 ? "Start lesson" : "Continue lesson"}
          </Link>
        </section>
      )}

      <section className="card flex flex-col gap-3">
        <h2 className="font-display text-lg font-bold">Every lesson has the same four steps</h2>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">
          {STEPS.map((s, i) => (
            <div key={s.title} className="flex gap-2.5">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
              <div>
                <div className="font-semibold">{s.title}</div>
                <div className="text-[13px] text-body">{s.text}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(480px,100%),1fr))]">
        {LEVELS.map((level) => {
          const ids = level.lessons.map((_, i) => `${level.n}-${i + 1}`);
          const finished = ids.filter((id) => done?.includes(id)).length;
          const written = ids.filter(isWritten).length;
          const complete = finished === ids.length;
          const started = finished > 0;
          const badge = complete ? "bg-up-tint text-up" : started || written > 0 ? "bg-accent text-white" : "bg-flat-tint text-flat";
          return (
            <section key={level.n} className="card flex flex-col gap-2.5">
              <div className="flex items-center gap-3">
                <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-[15px] font-bold ${badge}`}>{level.n}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-bold">{level.name}</h2>
                  <div className="text-[12.5px] text-body">
                    {level.lessons.length} lessons · about {level.minutes} minutes
                  </div>
                </div>
                {complete ? (
                  <span className="chip chip-up">Done</span>
                ) : written === 0 ? (
                  <span className="chip chip-flat">Not written yet</span>
                ) : (
                  <span className="chip chip-accent">
                    {finished} of {ids.length} done
                  </span>
                )}
              </div>
              <p className="text-[13.5px] text-[#2B2748]">
                <strong>After this level you can</strong> {level.goal}
              </p>
              <ol className="list-decimal gap-x-7 pl-5 text-[13px] leading-[1.7] text-body sm:columns-2">
                {level.lessons.map((title, i) => {
                  const id = ids[i];
                  if (!isWritten(id)) return <li key={id}>{title}</li>;
                  const isDone = !!done?.includes(id);
                  return (
                    <li key={id} className={isDone ? "text-up" : undefined}>
                      <Link href={`/academy/${id}`} className={isDone ? "!text-up" : "font-semibold"}>
                        {title}
                        {isDone ? " ✓" : ""}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </>
  );
}
