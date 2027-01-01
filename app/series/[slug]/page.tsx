import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getAllSeries, getSeries } from "@/lib/blog";
import { formatBlogDate, readingMinutes } from "@/lib/blog-shared";
import { pageMetadata } from "@/lib/site";

// Series come from the `series` frontmatter of published posts; any other slug is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getAllSeries()).map((series) => ({ slug: series.slug }));
}

function partCount(n: number): string {
  return `${n} ${n === 1 ? "part" : "parts"}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const series = await getSeries(slug);
  if (!series) return { title: "Series Not Found", robots: { index: false, follow: true } };
  return pageMetadata({
    title: series.name,
    description: `${series.name}: a series of posts in order, ${partCount(series.posts.length)} so far. ${series.posts[0].excerpt}`.slice(0, 160),
    path: `/series/${series.slug}`,
    ogSubtitle: `Series · ${partCount(series.posts.length)}`,
  });
}

export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const series = await getSeries(slug);
  if (!series) notFound();

  return (
    <article>
      <Link href="/" className="back-link">
        ← all writing
      </Link>
      <p className="section-label project-eyebrow">Series · {partCount(series.posts.length)}</p>
      <h1 className="page-title">{series.name}</h1>

      <ol className="post-list">
        {series.posts.map((post, i) => (
          <li key={post.slug} className="post-row no-thumb">
            <span className="post-date">Part {i + 1}</span>
            <div className="post-body">
              <h2 className="post-title">
                <Link href={`/blog/${post.slug}`}>{post.title}</Link>
              </h2>
              <p className="post-excerpt">{post.excerpt}</p>
              <span className="post-info">
                <time dateTime={post.published_at}>{formatBlogDate(post.published_at)}</time> ·{" "}
                {readingMinutes(post.content)} min read
              </span>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
