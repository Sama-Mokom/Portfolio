import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { articles } from "@/content/articles";
import { profile } from "@/content/profile";
import { allTags, getArticlesByTag, isThinTag } from "@/lib/content";
import { siteUrl, hasProductionUrl } from "@/lib/metadata";

/** Newest date across the profile revision and every published article.
 * Derived rather than hardcoded so `lastmod` cannot silently go stale. */
const siteUpdated = [profile.lastUpdated, ...articles.map((a) => a.date)]
  .sort()
  .at(-1)!;

export default function sitemap(): MetadataRoute.Sitemap {
  if (!hasProductionUrl) return [];

  const corePages = [
    { path: "", changeFrequency: "monthly" as const, priority: 1 },
    { path: "/work", changeFrequency: "monthly" as const, priority: 0.9 },
    { path: "/about", changeFrequency: "monthly" as const, priority: 0.8 },
    { path: "/writing", changeFrequency: "monthly" as const, priority: 0.8 },
    { path: "/lab", changeFrequency: "monthly" as const, priority: 0.7 },
    { path: "/now", changeFrequency: "monthly" as const, priority: 0.7 },
    { path: "/contact", changeFrequency: "yearly" as const, priority: 0.5 },
    { path: "/resume", changeFrequency: "monthly" as const, priority: 0.8 },
  ].map(({ path, ...entry }) => ({
    url: `${siteUrl}${path}`,
    lastModified: siteUpdated,
    ...entry,
  }));

  const projectPages: MetadataRoute.Sitemap = projects.map((project) => ({
    url: `${siteUrl}/work/${project.slug}`,
    lastModified: siteUpdated,
    changeFrequency: project.status.toLowerCase().includes("active")
      ? "monthly"
      : "yearly",
    priority: project.featured ? 0.8 : 0.7,
  }));

  const articlePages: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${siteUrl}/writing/${article.slug}`,
    lastModified: article.date,
    changeFrequency: "yearly",
    priority: 0.7,
  }));

  /** Each tag archive reports the newest post it actually lists, not the
   * newest post on the site — otherwise every tag claims a fresh change.
   * Archives listing a single post are noindexed, so they stay out of here. */
  const tagPages: MetadataRoute.Sitemap = allTags
    .filter((tag) => !isThinTag(tag))
    .map((tag) => ({
      url: `${siteUrl}/writing/tags/${tag}`,
      lastModified:
        getArticlesByTag(tag)
          .map((article) => article.date)
          .sort()
          .at(-1) ?? siteUpdated,
      changeFrequency: "monthly",
      priority: 0.5,
    }));

  return [...corePages, ...projectPages, ...articlePages, ...tagPages];
}
