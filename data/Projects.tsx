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


export const PROJECT: ProjectProps[] = [
    {
        slug: 'drymdf',
        name: 'DryMDF',
        platform: 'macOS app',
        tagline: 'An offline Markdown editor for the Mac with a live PDF preview, Mermaid diagrams and PDF, HTML or Markdown export. Write on the left, check the real PDF page on the right. Everything works offline.',
        overview: [
            'DryMDF started as a web app for turning Markdown into good-looking PDFs. Now it is a Mac app with no account and no server. Nothing is sent anywhere unless you turn on a hosted AI provider. Open a .md file or start a draft, keep related files together in a workspace, and come back to unsaved work after a restart.',
        ],
        github: 'https://github.com/ajay-mandal/DryMDF',
        image: '/images/projects/drymdf-mac.jpg',
        imageAlt: 'DryMDF on macOS: Markdown on the left and the A4 PDF preview with a Mermaid flowchart on the right',
        imageCaption: 'PDF mode. The preview is the A4 page that gets exported, Mermaid diagram included.',
        gallery: [
            {
                src: '/images/projects/drymdf-mac-editor.jpg',
                alt: 'DryMDF editor mode with a Markdown file on the left and its rendered preview on the right',
                caption: 'Editor mode. Markdown on the left, the rendered document on the right.',
            },
        ],
        features: [
            'Opens and saves local Markdown files, including images next to them',
            'Live preview and a paged PDF preview that matches the export',
            'Mermaid diagrams, KaTeX math and highlighted code blocks',
            'Workspaces that group files, with a recoverable draft for each',
            'Exports PDF, HTML and Markdown, all offline',
        ],
        sections: [
            {
                title: 'Settings and AI',
                paragraphs: [
                    'AI help with editing is optional. Sign in with ChatGPT, point it at any OpenAI-compatible endpoint, or keep everything on the Mac with Ollama or LM Studio. It is off by default, and editing and export work without it.',
                ],
                gallery: [
                    {
                        src: '/images/projects/drymdf-mac-ai.jpg',
                        alt: 'DryMDF AI provider settings with ChatGPT, OpenAI-compatible, Ollama and LM Studio options',
                        caption: 'AI providers in Settings. The connection test sends a fixed message, never your document.',
                    },
                    {
                        src: '/images/projects/drymdf-mac-settings.jpg',
                        alt: 'DryMDF general settings for appearance, restoring the last session and export notifications',
                        caption: 'General settings: appearance, session restore and export notifications.',
                    },
                ],
            },
            {
                title: "How it's built",
                paragraphs: [
                    'The first version was a Next.js editor in front of a NestJS API that rendered PDFs with Puppeteer through a Redis job queue. For the Mac app the editor runs inside Electron and the print layout moved into the app, so the preview and the exported file come from the same code.',
                ],
            },
        ],
        download: {
            label: 'Download for Mac',
            extension: '.dmg',
            requirements: 'Apple Silicon (M1 or later)',
            note: 'Not notarized yet. If macOS blocks the first launch, open System Settings → Privacy & Security and choose Open Anyway.',
        },
        category: 'DESKTOP APP',
        year: '2026',
        stack: ['Electron', 'Next.js', 'TypeScript', 'CodeMirror 6', 'Mermaid', 'KaTeX', 'Zustand', 'Tailwind'],
    }
]

/** One-line summary: the first sentence of the tagline. */
export function projectSummary(project: Pick<ProjectProps, "tagline">): string {
  return project.tagline.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? project.tagline;
}

export function getProjectBySlug(slug: string): ProjectProps | undefined {
  return PROJECT.find((p) => p.slug === slug);
}
