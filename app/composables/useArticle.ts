import type { Article, ArticleSummary } from '#shared/types/content'

export const useArticle = (slug: MaybeRef<string>) =>
  useFetch<Article>(() => `/api/articles/${unref(slug)}`, { key: `article-${unref(slug)}` })

export const useIssueArticles = (issue: MaybeRef<number>) =>
  useFetch<ArticleSummary[]>('/api/articles', { query: { issue }, key: `issue-${unref(issue)}` })
