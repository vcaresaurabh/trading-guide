import { Suspense } from "react";
import { LessonScreen } from "@/components/academy/LessonScreen";
import { ALL_LESSONS } from "@/lib/academy/curriculum";

/** Every lesson address is known in advance, so all of them are built as static pages. */
export function generateStaticParams() {
  return ALL_LESSONS.map((l) => ({ lessonId: l.id }));
}

export default function Page(props: PageProps<"/academy/[lessonId]">) {
  // The address is read inside Suspense so moving between lessons stays instant.
  return (
    <Suspense fallback={<div className="skeleton h-40 w-full rounded-2xl" aria-label="Loading lesson" />}>
      <Lesson params={props.params} />
    </Suspense>
  );
}

async function Lesson({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  return <LessonScreen lessonId={lessonId} />;
}
