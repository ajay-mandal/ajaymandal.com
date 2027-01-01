import Link from "next/link";
import { getProjects, projectSummary, type ProjectProps } from "@/data/Projects";
import page from "@/content/projects-page.json";
import { getLatestDownload, getMergedContributions, getRepoStats, repoSlug } from "@/lib/github";
import { formatBlogDate } from "@/lib/blog-shared";
import JsonLd from "@/components/global/JsonLd";
import { AUTHOR, PERSON_ID, SITE_URL, WEBSITE_ID, absoluteUrl, pageMetadata } from "@/lib/site";

const GITHUB_USER = AUTHOR.sameAs.find((u) => u.includes("github.com"))?.split("/").pop() ?? "";

export const metadata = pageMetadata({
  title: "Projects",
  description: page.description,
  path: "/projects",
  ogSubtitle: "Apps & open-source work",
});

const projectsJsonLd = (projects: ProjectProps[]) => [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": absoluteUrl("/projects#page"),
    url: absoluteUrl("/projects"),
    name: "Projects — Ajay Mandal",
    description: page.description,
    isPartOf: { "@id": WEBSITE_ID },
    author: { "@id": PERSON_ID },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: projects.map((project, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/projects/${project.slug}`),
        name: project.name,
      })),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Projects", item: absoluteUrl("/projects") },
    ],
  },
];

export default async function ProjectsPage() {
  const allProjects = getProjects();
  const projects = [...allProjects].sort((a, b) => Number(b.year) - Number(a.year));
  const [stats, downloads, contributions] = await Promise.all([
    Promise.all(projects.map((p) => getRepoStats(p.github))),
    Promise.all(projects.map((p) => (p.download ? getLatestDownload(p.github, p.download.extension) : null))),
    GITHUB_USER ? getMergedContributions(GITHUB_USER) : Promise.resolve([]),
  ]);

  return (
    <>
      <JsonLd data={projectsJsonLd(allProjects)} />
      <h1 className="page-title">Projects</h1>
      <p className="page-lede">{page.lede}</p>

      <section aria-labelledby="projects-h">
        <div className="rule-label">
          <h2 id="projects-h">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </h2>
        </div>
        {projects.map((project, i) => {
          const repo = stats[i];
          const download = downloads[i];
          const meta = [
            download && `v${download.version}`,
            repo && `last push ${formatBlogDate(repo.pushedAt)}`,
            repo?.language ?? project.stack[0],
          ].filter(Boolean);
          return (
            <article key={project.slug} className="project-card">
              {project.image && (
                <Link href={`/projects/${project.slug}`} className="figure-frame project-shot" tabIndex={-1} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static image from /public */}
                  <img src={project.image} alt="" loading="lazy" />
                </Link>
              )}
              <h3 className="project-name">
                <Link href={`/projects/${project.slug}`}>{project.name}</Link>
                {project.platform && <span className="platform-tag mono">{project.platform}</span>}
              </h3>
              <p className="project-desc">{projectSummary(project)}</p>
              <div className="project-foot">
                <span className="mono meta">{meta.join(" · ")}</span>
                <span className="links">
                  {project.download && (
                    <a className="download-link" href={download?.assetUrl ?? `${project.github}/releases`}>
                      ↓ {project.download.label}
                    </a>
                  )}
                  <a className="mono repo-link" href={project.github}>
                    {repoSlug(project.github) ?? "GitHub"} ↗
                  </a>
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {contributions.length > 0 && (
        <section className="oss" aria-labelledby="oss-h">
          <div className="rule-label">
            <h2 id="oss-h">Open source contributions</h2>
          </div>
          <p className="page-lede oss-lede">{page.contributionsLede}</p>
          <ul className="oss-list">
            {contributions.map((c) => (
              <li key={c.url} className="oss-row">
                <span className="post-date">{formatBlogDate(c.mergedAt)}</span>
                <div>
                  <h3 className="post-title">
                    <a href={c.url}>{c.title}</a>
                  </h3>
                  <p className="oss-meta">
                    <span className="mono">{c.repo}</span>
                    <a href={c.url}>PR #{c.number} · merged ↗</a>
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="oss-all">
            <a href={`https://github.com/pulls?q=${encodeURIComponent(`is:pr author:${GITHUB_USER} -user:${GITHUB_USER}`)}`}>
              All my pull requests on GitHub ↗
            </a>
          </p>
        </section>
      )}
    </>
  );
}
