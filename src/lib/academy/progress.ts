"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Lesson progress, shared by every component on the page and saved through /api/progress. */

let done: string[] | null = null; // null until the first load finishes
let loading = false;
const listeners = new Set<() => void>();

function emit(next: string[]): void {
  done = next;
  for (const l of listeners) l();
}

async function load(): Promise<void> {
  if (loading || done !== null) return;
  loading = true;
  try {
    const res = await fetch("/api/progress", { cache: "no-store" });
    const body = (await res.json()) as { lessonsDone?: string[] };
    emit(Array.isArray(body.lessonsDone) ? body.lessonsDone : []);
  } catch {
    emit([]);
  } finally {
    loading = false;
  }
}

export async function markLessonDone(lessonId: string): Promise<boolean> {
  if (done?.includes(lessonId)) return true;
  emit([...(done ?? []), lessonId]); // show it at once, then confirm with the server
  try {
    const res = await fetch("/api/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId }) });
    if (!res.ok) throw new Error(String(res.status));
    const body = (await res.json()) as { lessonsDone: string[] };
    emit(body.lessonsDone);
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Ids of finished lessons, or null while they are still loading. */
export function useLessonsDone(): string[] | null {
  useEffect(() => {
    void load();
  }, []);
  return useSyncExternalStore(subscribe, () => done, () => null);
}
