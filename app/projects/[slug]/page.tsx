import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProjectBySlug, getProjects, type ProjectProps } from "@/data/Projects";
import JsonLd from "@/components/global/JsonLd";
import { formatBlogDate } from "@/lib/blog-shared";
import { formatSize, getLatestDownload, getRepoStats, repoSlug, type ReleaseDownload } from "@/lib/github";
import type { Shot } from "@/data/Projects";
import { AUTHOR, PERSON_ID, SITE_URL, absoluteUrl, pageMetadata } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return getProjects().map((project) => ({ slug: project.slug }));
}

function projectDescription(project: ProjectProps): string {
  return project.tagline.length > 160 ? `${project.tagline.slice(0, 157).trimEnd()}...` : project.tagline;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project Not Found", robots: { index: false, follow: true } };

  return {
    ...pageMetadata({
      title: project.name,
      description: projectDescription(project),
      path: `/projects/${project.slug}`,
      image: project.image,
      ogSubtitle: `${project.category} · ${project.stack.slice(0, 3).join(" · ")}`,
    }),
    keywords: [project.name, ...project.stack.map((s) => s.toLowerCase()), "open source", AUTHOR.name],
  };
}

function projectJsonLd(project: ProjectProps, download: ReleaseDownload | null) {
  const url = absoluteUrl(`/projects/${project.slug}`);
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      "@id": `${url}#software`,
      name: project.name,
      description: project.tagline,
      url,
      codeRepository: project.github,
      ...(project.live ? { targetProduct: { "@type": "WebApplication", name: project.name, url: project.live, applicationCategory: "DeveloperApplication", operatingSystem: "Web" } } : {}),
      ...(download
        ? {
            targetProduct: {
              "@type": "SoftwareApplication",
              name: project.name,
              applicationCategory: "DeveloperApplication",
              operatingSystem: "macOS",
              softwareVersion: download.version,
              downloadUrl: download.assetUrl,
              fileSize: formatSize(download.sizeBytes),
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
          }
        : {}),
      ...(project.image ? { image: absoluteUrl(project.image) } : {}),
      keywords: project.stack.join(", "),
      dateCreated: project.year,
      author: { "@type": "Person", "@id": PERSON_ID, name: AUTHOR.name, url: SITE_URL },
      ...(project.blogLink ? { subjectOf: { "@type": "BlogPosting", url: absoluteUrl(project.blogLink) } } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Projects", item: absoluteUrl("/projects") },
        { "@type": "ListItem", position: 3, name: project.name, item: url },
      ],
    },
  ];
}

function Figure({ shot }: { shot: Shot }) {
  return (
    <figure className="project-figure">
      <div className="figure-frame">
        {/* eslint-disable-next-line @next/next/no-img-element -- static image from /public */}
        <img src={shot.src} alt={shot.alt} loading="lazy" />
      </div>
      {shot.caption && <figcaption>{shot.caption}</figcaption>}
    </figure>
  );
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  const [repo, download] = await Promise.all([
    getRepoStats(project.github),
    project.download ? getLatestDownload(project.github, project.download.extension) : null,
  ]);

  const facts = [
    download && ["Version", `v${download.version}`],
    download && ["Released", formatBlogDate(download.publishedAt)],
    repo && ["Last push", formatBlogDate(repo.pushedAt)],
    repo?.language && ["Language", repo.language],
    repo?.license && ["License", repo.license],
  ].filter(Boolean) as [string, string][];

  const eyebrow = [project.platform, "open source", repo?.license].filter(Boolean).join(" · ");

  return (
    <article>
      <JsonLd data={projectJsonLd(project, download)} />
      <Link href="/projects" className="back-link">
        ← projects
      </Link>

      {eyebrow && <p className="section-label project-eyebrow">{eyebrow}</p>}
      <h1 className="page-title">{project.name}</h1>

      {project.image && (
        <div style={{ marginTop: 24 }}>
          <Figure shot={{ src: project.image, alt: project.imageAlt ?? `${project.name} screenshot`, caption: project.imageCaption }} />
        </div>
      )}

      <p className="page-lede project-lede">{project.tagline}</p>

      {project.download && (
        <div className="download-card">
          <div className="download-actions">
            <a className="button-primary" href={download?.assetUrl ?? `${project.github}/releases`}>
              ↓ {project.download.label}
            </a>
            {download && <a href={download.notesUrl}>Release notes ↗</a>}
            <a href={project.github}>Source ↗</a>
          </div>
          <p className="mono meta download-meta">
            {[
              download && `v${download.version}`,
              project.download.requirements,
              download && formatSize(download.sizeBytes),
              download?.prerelease && "pre-release",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {project.download.note && <p className="download-note">{project.download.note}</p>}
        </div>
      )}

      {facts.length > 0 && (
        <dl className="repo-stats">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {!project.download && (
        <p className="repo-links">
          <a className="mono" href={project.github}>
            {repoSlug(project.github) ?? "GitHub"} ↗
          </a>
          {project.live && <a href={project.live}>{project.live.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</a>}
          {project.blogLink && <Link href={project.blogLink}>read the write-up →</Link>}
        </p>
      )}

      {project.overview && project.overview.length > 0 && (
        <div className="prose project-text" style={{ marginTop: 28 }}>
          {project.overview.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
        </div>
      )}

      {project.gallery?.map((shot) => <Figure key={shot.src} shot={shot} />)}

      {project.features && project.features.length > 0 && (
        <section className="section project-section" aria-labelledby="features-h">
          <h2 id="features-h" className="section-label">
            What it does
          </h2>
          <ul className="prose project-text project-list">
            {project.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </section>
      )}

      {project.sections?.map((section, i) => (
        <section key={section.title} className="section project-section" aria-labelledby={`section-${i}-h`}>
          <h2 id={`section-${i}-h`} className="section-label">
            {section.title}
          </h2>
          <div className="prose project-text">
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
          </div>
          {section.gallery?.map((shot) => <Figure key={shot.src} shot={shot} />)}
        </section>
      ))}

      {project.metrics && project.metrics.length > 0 && (
        <section className="section" aria-labelledby="highlights-h">
          <h2 id="highlights-h" className="section-label">
            Highlights
          </h2>
          <ul className="chips muted">
            {project.metrics.map((m) => (
              <li key={m.label}>
                {m.value} <span className="meta">{m.label.toLowerCase()}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section" aria-labelledby="stack-h">
        <h2 id="stack-h" className="section-label">
          Stack
        </h2>
        <ul className="chips">
          {project.stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
