import type { ReactNode } from "react";

export interface QuizQuestion {
  q: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  /** Shown after answering, right or wrong. */
  why: string;
}

export interface LessonContent {
  /** The whole lesson in one or two sentences. */
  idea: string;
  /** Step 1: the explanation, with its diagram. */
  learn: ReactNode;
  /** Step 2: the idea on a chart or in a worked example. */
  example: { title: string; body: ReactNode };
  mistakes: string[];
  /** Step 3: three questions. */
  quiz: QuizQuestion[];
  /** Step 4: something to go and find on the live chart or in a tool. */
  live: { text: string; href: string; cta: string };
  words: { term: string; meaning: string }[];
}
