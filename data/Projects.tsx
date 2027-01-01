import fs from "node:fs";
import path from "node:path";

export type Metric = {
  value: string;
  label: string;
};

export type Shot = {
  src: string;
  alt: string;
  /** Short line shown under the image. */
  caption?: string;
};

export type ProjectSection = {
  title: string;
  paragraphs?: string[];
  gallery?: Shot[];
};

export type ProjectProps = {
  /** URL segment for /projects/[slug]. Keep stable once published: changing it breaks indexed links. */
  slug: string;
  name: string;
  tagline: string;
  /** Small tag next to the name, e.g. "macOS app". */
  platform?: string;
  /** Long-form paragraphs shown on the project page. More real detail here = more search queries it can rank for. */
  overview?: string[];
  /** Bullet list of key features shown on the project page. */
  features?: string[];
  /** Screenshot under /public, used for the project page and its share image. */
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  /** More screenshots shown on the project page after the overview. */
  gallery?: Shot[];
  /** Extra titled sections after the features. */
  sections?: ProjectSection[];
  /**
   * Installer from the repo's GitHub releases. The newest non-draft release with an
   * asset ending in `extension` is linked at build time (see getLatestDownload).
   */
  download?: {
    label: string;
    extension: string;
    /** Hardware or OS requirement, e.g. "Apple Silicon (M1 or later)". */
    requirements: string;
    /** First-launch help shown under the button. */
    note?: string;
  };
  blogLink?: string;
  github: string;
  live?: string;
  category: string;
  year: string;
  stack: string[];
  metrics?: Metric[];
};


const PROJECTS_DIR = path.join(process.cwd(), "content", "projects");

const REQUIRED = ["slug", "name", "tagline", "github", "category", "year", "stack"] as const;

/** Every project, from content/projects/<slug>.json. */
export function getProjects(): ProjectProps[] {
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => {
      const { download, ...project } = JSON.parse(fs.readFileSync(path.join(PROJECTS_DIR, file), "utf-8"));
      const missing = REQUIRED.filter((key) => !project[key]?.length);
      if (missing.length > 0) throw new Error(`[projects] content/projects/${file}: missing ${missing.join(", ")}`);
      // Keystatic stores the optional download block as { discriminant, value }.
      return { ...project, download: download?.discriminant ? download.value : undefined };
    });
}

/** One-line summary: the first sentence of the tagline. */
export function projectSummary(project: Pick<ProjectProps, "tagline">): string {
  return project.tagline.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? project.tagline;
}

export function getProjectBySlug(slug: string): ProjectProps | undefined {
  return getProjects().find((p) => p.slug === slug);
}
