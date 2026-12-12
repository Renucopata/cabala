export default defineEventHandler((event) => {
  const issue = Number(getRouterParam(event, 'id'))
  return Number.isInteger(issue) ? getIssueAds(issue) : []
})
