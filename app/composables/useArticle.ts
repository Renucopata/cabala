import type { Article, ArticleSummary, Issue } from '#shared/types/content'
import type { Ad } from '#shared/types/ads'

export const useArticle = (slug: MaybeRef<string>) =>
  useFetch<Article>(() => `/api/articles/${unref(slug)}`, { key: `article-${unref(slug)}` })

export const useIssueArticles = (issue: MaybeRef<number>) =>
  useFetch<ArticleSummary[]>('/api/articles', { query: { issue }, key: `issue-${unref(issue)}` })

/** An issue by number, or the newest one. */
export const useIssue = (id: number | 'latest') =>
  useFetch<Issue>(`/api/issues/${id}`, { key: `album-${id}` })

/** An issue's ads. If they fail to load the page simply has none. */
export const useIssueAds = (issue: number) =>
  useFetch<Ad[]>(`/api/issues/${issue}/ads`, { key: `ads-${issue}`, default: () => [] })
