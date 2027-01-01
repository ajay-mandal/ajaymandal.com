import type { MetadataRoute } from "next";
import { getAllPosts, getAllSeries } from "@/lib/blog";
import { getProjects } from "@/data/Projects";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPosts();
  const latestPost = posts[0]?.updated_at ?? posts[0]?.published_at;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: latestPost, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/projects"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/life"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.6 },
  ];

  const projectRoutes: MetadataRoute.Sitemap = getProjects().map((project) => ({
    url: absoluteUrl(`/projects/${project.slug}`),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: post.updated_at || post.published_at,
    changeFrequency: "monthly",
    priority: 0.8,
    ...(post.cover_image ? { images: [absoluteUrl(post.cover_image)] } : {}),
  }));

  const seriesRoutes: MetadataRoute.Sitemap = (await getAllSeries()).map((series) => ({
    url: absoluteUrl(`/series/${series.slug}`),
    lastModified: series.posts.at(-1)?.published_at,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...projectRoutes, ...postRoutes, ...seriesRoutes];
}
