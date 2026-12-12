import { LessonScreen } from "@/components/academy/LessonScreen";
import { ALL_LESSONS } from "@/lib/academy/curriculum";

/** Every lesson address is known in advance, so all of them are built as static pages. */
export function generateStaticParams() {
  return ALL_LESSONS.map((l) => ({ lessonId: l.id }));
}

export default async function Page(props: PageProps<"/academy/[lessonId]">) {
  const { lessonId } = await props.params;
  return <LessonScreen lessonId={lessonId} />;
}
