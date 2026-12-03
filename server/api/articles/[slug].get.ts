export default defineEventHandler(async (event) => {
  const article = await getArticle(getRouterParam(event, 'slug') ?? '')
  if (!article) throw createError({ statusCode: 404, message: 'Artículo no encontrado' })
  return article
})
