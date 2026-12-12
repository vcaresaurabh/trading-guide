import type { LessonContent } from "../types";
import { LEVEL_1 } from "./level1";

/** Every lesson that has been written so far, by id. Lessons not listed here show as "not written yet". */
export const LESSONS: Record<string, LessonContent> = {
  ...LEVEL_1,
};

export function isWritten(id: string): boolean {
  return id in LESSONS;
}
