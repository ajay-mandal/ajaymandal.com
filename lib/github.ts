/**
 * Public GitHub data for project pages. Fetched at build time and refreshed
 * at most once a day; any failure (rate limit, network) returns null and the
 * page simply leaves that part out. Set GITHUB_TOKEN to raise the rate limit.
 */

export type RepoStats = {
  fullName: string;
  url: string;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  license: string | null;
  pushedAt: string;
};

export type ReleaseDownload = {
  /** "0.1.1", from the tag with any leading "v" removed. */
  version: string;
  publishedAt: string;
  prerelease: boolean;
  /** Release page on GitHub (notes and checksums). */
  notesUrl: string;
  /** Direct link to the installer asset. */
  assetUrl: string;
  assetName: string;
  sizeBytes: number;
};

export type Contribution = {
  title: string;
  url: string;
  number: number;
  /** "owner/repo" */
  repo: string;
  mergedAt: string;
};

const DAY = 60 * 60 * 24;

/** "https://github.com/owner/repo" → "owner/repo" */
export function repoSlug(githubUrl: string): string | null {
  return githubUrl.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/)?.[1].replace(/\.git$/, "") ?? null;
}

/** GET an api.github.com path as JSON, cached for a day; null on any failure. */
async function githubJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "ajaymandal.com",
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
      next: { revalidate: DAY },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getRepoStats(githubUrl: string): Promise<RepoStats | null> {
  const slug = repoSlug(githubUrl);
  if (!slug) return null;
  const r = await githubJson<any>(`/repos/${slug}`);
  if (!r) return null;
  return {
    fullName: r.full_name,
    url: r.html_url,
    stars: r.stargazers_count,
    forks: r.forks_count,
    openIssues: r.open_issues_count,
    language: r.language,
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null,
    pushedAt: r.pushed_at,
  };
}

/**
 * Newest published release (pre-releases included, drafts skipped) that has an
 * asset with the given extension. GitHub's /releases/latest skips pre-releases
 * and installer names change per version, so the link is resolved here.
 */
export async function getLatestDownload(githubUrl: string, extension: string): Promise<ReleaseDownload | null> {
  const slug = repoSlug(githubUrl);
  if (!slug) return null;
  const releases = await githubJson<any[]>(`/repos/${slug}/releases?per_page=20`);
  if (!Array.isArray(releases)) return null;
  for (const release of releases) {
    if (release.draft) continue;
    const asset = (release.assets ?? []).find((a: any) => typeof a.name === "string" && a.name.endsWith(extension));
    if (!asset) continue;
    return {
      version: String(release.tag_name).replace(/^v/, ""),
      publishedAt: release.published_at,
      prerelease: Boolean(release.prerelease),
      notesUrl: release.html_url,
      assetUrl: asset.browser_download_url,
      assetName: asset.name,
      sizeBytes: asset.size,
    };
  }
  return null;
}

/** Merged pull requests by `user` to public repositories they don't own, newest merge first. */
export async function getMergedContributions(user: string): Promise<Contribution[]> {
  const q = encodeURIComponent(`author:${user} type:pr is:merged is:public -user:${user}`);
  const data = await githubJson<{ items?: any[] }>(`/search/issues?q=${q}&per_page=50`);
  return (data?.items ?? [])
    .filter((item) => item.pull_request?.merged_at)
    .map((item) => ({
      // Drop leading gitmoji shortcodes such as ":bug: " that some projects require in titles.
      title: String(item.title).replace(/^(?::[a-z0-9_+-]+:\s*)+/i, ""),
      url: item.html_url,
      number: item.number,
      repo: String(item.repository_url).replace("https://api.github.com/repos/", ""),
      mergedAt: item.pull_request.merged_at,
    }))
    .sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
}

/** 136556462 → "130 MB" */
export function formatSize(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))}\u00a0MB`;
}
