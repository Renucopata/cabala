export default defineEventHandler(async (event) => {
  const edition = await getEdition(getRouterParam(event, 'id') ?? '')
  if (!edition) throw createError({ statusCode: 404, message: 'Edición no encontrada' })
  return edition
})
