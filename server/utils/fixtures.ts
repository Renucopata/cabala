import type { Article, ArticleSummary, Issue } from '#shared/types/content'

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
    .map(({ slug, title, dek, section, issue, hero, layout, sticker }) => ({ slug, title, dek, section, issue, hero, layout, sticker }))
}

const issues = () => useStorage('assets:issues')

/** An issue with its articles in order. `latest` is the highest number. */
export async function getIssue(id: string): Promise<Issue | null> {
  let number = Number(id)
  if (id === 'latest') {
    const keys = await issues().getKeys()
    number = Math.max(...keys.map((k) => Number.parseInt(k)).filter(Number.isFinite))
  }
  if (!Number.isInteger(number)) return null
  const meta = await issues().getItem<Omit<Issue, 'articles'>>(`${number}.json`)
  if (!meta) return null
  const { title, date, accent } = meta
  return { number, title, date, accent, articles: await listArticles(number) }
}
