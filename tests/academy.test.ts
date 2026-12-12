import { describe, expect, it } from "vitest";
import { ALL_LESSONS, LEVELS, TOTAL_LESSONS, findLesson, neighbours } from "@/lib/academy/curriculum";
import { LESSONS } from "@/lib/academy/lessons";

describe("curriculum", () => {
  it("has 8 levels and 64 lessons with unique ids", () => {
    expect(LEVELS).toHaveLength(8);
    expect(TOTAL_LESSONS).toBe(64);
    expect(new Set(ALL_LESSONS.map((l) => l.id)).size).toBe(64);
  });

  it("finds a lesson and its neighbours across a level boundary", () => {
    expect(findLesson("1-3")?.title).toMatch(/candle/i);
    expect(findLesson("9-1")).toBeUndefined();
    expect(neighbours("1-1").prev).toBeUndefined();
    expect(neighbours("1-9").next?.id).toBe("2-1");
    expect(neighbours("2-1").prev?.id).toBe("1-9");
  });
});

describe("written lessons", () => {
  const entries = Object.entries(LESSONS);

  it("covers all of Level 1 and only ids that exist in the curriculum", () => {
    for (let i = 1; i <= LEVELS[0].lessons.length; i++) expect(LESSONS[`1-${i}`]).toBeDefined();
    for (const [id] of entries) expect(findLesson(id)).toBeDefined();
  });

  it.each(entries)("lesson %s is complete", (_id, lesson) => {
    expect(lesson.idea.length).toBeGreaterThan(20);
    expect(lesson.mistakes).toHaveLength(2);
    expect(lesson.words.length).toBeGreaterThan(0);
    expect(lesson.live.href.startsWith("/")).toBe(true);
    expect(lesson.quiz).toHaveLength(3);
    for (const q of lesson.quiz) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(q.why.length).toBeGreaterThan(10);
    }
  });
});
