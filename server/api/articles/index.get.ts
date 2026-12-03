export default defineEventHandler(async (event) => {
  const { issue } = getQuery(event)
  return listArticles(issue ? Number(issue) : undefined)
})
