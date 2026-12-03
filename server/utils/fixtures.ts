import type { Article, ArticleSummary } from '#shared/types/content'

const storage = () => useStorage('assets:fixtures')

export async function getArticle(slug: string): Promise<Article | null> {
  return (await storage().getItem<Article>(`${slug}.json`)) ?? null
}

export async function listArticles(issue?: number): Promise<ArticleSummary[]> {
  const keys = await storage().getKeys()
  const all = await Promise.all(keys.filter((k) => k.endsWith('.json')).map((k) => storage().getItem<Article>(k)))
  return all
    .filter((a): a is Article => !!a && (issue === undefined || a.issue?.number === issue))
    .sort((a, b) => (a.issue?.order ?? 0) - (b.issue?.order ?? 0))
    .map(({ slug, title, dek, section, issue, hero, layout }) => ({ slug, title, dek, section, issue, hero, layout }))
}
