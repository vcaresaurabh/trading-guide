import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Everything the portal remembers lives in one JSON file on this computer:
 * data/portal.json in the project folder. Nothing is sent anywhere.
 * (A plain file is used instead of a database so the project needs no native
 * modules to install on Windows.)
 */

export interface PortalData {
  version: 1;
  /** Ids of lessons whose quick check has been passed, e.g. "1-3". */
  lessonsDone: string[];
}

const FILE = path.join(process.cwd(), "data", "portal.json");
const EMPTY: PortalData = { version: 1, lessonsDone: [] };

export async function readPortal(): Promise<PortalData> {
  try {
    const raw = JSON.parse(await readFile(FILE, "utf8")) as Partial<PortalData>;
    return { version: 1, lessonsDone: Array.isArray(raw.lessonsDone) ? raw.lessonsDone.filter((x): x is string => typeof x === "string") : [] };
  } catch {
    return { ...EMPTY };
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Read, change and save in one step. Calls are queued so two saves cannot overwrite each other. */
export function updatePortal(change: (data: PortalData) => void): Promise<PortalData> {
  const run = queue.then(async () => {
    const data = await readPortal();
    change(data);
    await mkdir(path.dirname(FILE), { recursive: true });
    const tmp = `${FILE}.tmp`;
    await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await rename(tmp, FILE);
    return data;
  });
  queue = run.catch(() => undefined);
  return run;
}
