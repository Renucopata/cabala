export default defineEventHandler(async (event) => {
  const issue = await getIssue(getRouterParam(event, 'id') ?? '')
  if (!issue) throw createError({ statusCode: 404, message: 'Edición no encontrada' })
  return issue
})
