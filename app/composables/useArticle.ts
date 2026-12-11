import type { Article, ArticleSummary, Issue } from '#shared/types/content'

export const useArticle = (slug: MaybeRef<string>) =>
  useFetch<Article>(() => `/api/articles/${unref(slug)}`, { key: `article-${unref(slug)}` })

export const useIssueArticles = (issue: MaybeRef<number>) =>
  useFetch<ArticleSummary[]>('/api/articles', { query: { issue }, key: `issue-${unref(issue)}` })

/** An issue by number, or the newest one. */
export const useIssue = (id: number | 'latest') =>
  useFetch<Issue>(`/api/issues/${id}`, { key: `album-${id}` })
