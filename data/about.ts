import fs from "node:fs/promises";
import path from "node:path";
import { parseMarkdown } from "@/lib/markdown";

export type About = {
  description: string;
  stack: string[];
  skills: string[];
  /** What I'm doing now. `updated` is an ISO date. */
  now: { text: string; updated: string };
  /** The page text, rendered from the Markdown body. */
  html: string;
};

/** The /about page, from content/about.md. */
export async function getAbout(): Promise<About> {
  const raw = await fs.readFile(path.join(process.cwd(), "content", "about.md"), "utf-8");
  const { frontmatter, htmlContent } = await parseMarkdown(raw);
  const { description, stack = [], skills = [], now } = frontmatter;
  return {
    description,
    stack,
    skills,
    // YAML reads an unquoted date as a Date.
    now: { text: now.text, updated: new Date(now.updated).toISOString() },
    html: htmlContent,
  };
}
