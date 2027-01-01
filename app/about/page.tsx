import { getAbout } from "@/data/about";
import { socialLinks } from "@/data/social";
import { formatBlogDate } from "@/lib/blog-shared";
import GitHubActivity from "@/components/site/GitHubActivity";
import JsonLd from "@/components/global/JsonLd";
import { AUTHOR, WEBSITE_ID, absoluteUrl, pageMetadata, personJsonLd } from "@/lib/site";

export async function generateMetadata() {
  return pageMetadata({
    title: "About",
    description: (await getAbout()).description,
    path: "/about",
    ogSubtitle: AUTHOR.jobTitle,
  });
}

const GITHUB_USER = AUTHOR.sameAs.find((u) => u.includes("github.com"))?.split("/").pop() ?? "";

const aboutJsonLd = (skills: string[]) => ({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": absoluteUrl("/about#page"),
  url: absoluteUrl("/about"),
  name: `About ${AUTHOR.name}`,
  isPartOf: { "@id": WEBSITE_ID },
  mainEntity: personJsonLd({
    knowsAbout: [...new Set([...AUTHOR.knowsAbout, ...skills])],
  }),
});

export default async function AboutPage() {
  const about = await getAbout();
  return (
    <>
      <JsonLd data={aboutJsonLd(about.skills)} />
      <h1 className="page-title" style={{ marginBottom: 32 }}>
        About me
      </h1>

      <div className="prose about-text" dangerouslySetInnerHTML={{ __html: about.html }} />

      <section className="section" aria-labelledby="stack-h">
        <h2 id="stack-h" className="section-label">
          Stack
        </h2>
        <ul className="chips">
          {about.stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="skills-h">
        <h2 id="skills-h" className="section-label">
          Skills
        </h2>
        <ul className="chips muted">
          {about.skills.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="now-h">
        <h2 id="now-h" className="section-label">
          Now
        </h2>
        <p className="prose" style={{ margin: "0 0 6px", fontSize: 16, lineHeight: 1.6 }}>
          {about.now.text}
        </p>
        <span className="mono meta" style={{ fontSize: 12 }}>
          updated {formatBlogDate(about.now.updated)}
        </span>
      </section>

      <section aria-labelledby="else-h">
        <h2 id="else-h" className="section-label">
          Elsewhere
        </h2>
        <p className="elsewhere">
          {socialLinks.map((link) => (
            <a key={link.url} href={link.url} rel="me noopener">
              {link.name}
            </a>
          ))}
          <a href="/blog/rss.xml">RSS</a>
        </p>
      </section>

      <section className="section" style={{ paddingTop: 44, paddingBottom: 0 }} aria-labelledby="github-h">
        <h2 id="github-h" className="section-label">
          GitHub activity
        </h2>
        <GitHubActivity username={GITHUB_USER} />
      </section>
    </>
  );
}
