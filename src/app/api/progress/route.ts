import { findLesson } from "@/lib/academy/curriculum";
import { readPortal, updatePortal } from "@/lib/store/server";

/** GET /api/progress → { lessonsDone } */
export async function GET() {
  const data = await readPortal();
  return Response.json({ lessonsDone: data.lessonsDone });
}

/** POST /api/progress { lessonId } marks one lesson as done. */
export async function POST(request: Request) {
  let lessonId: unknown;
  try {
    lessonId = ((await request.json()) as { lessonId?: unknown }).lessonId;
  } catch {
    return Response.json({ error: "Expected JSON" }, { status: 400 });
  }
  if (typeof lessonId !== "string" || !findLesson(lessonId)) {
    return Response.json({ error: "Unknown lesson" }, { status: 400 });
  }
  const id = lessonId;
  const data = await updatePortal((d) => {
    if (!d.lessonsDone.includes(id)) d.lessonsDone.push(id);
  });
  return Response.json({ lessonsDone: data.lessonsDone });
}
