import { resolver } from "blitz"
import db from "db"
import { generateAccessToken } from "app/core/lib/generateAccessToken"

export default resolver.pipe(resolver.authorize(), async (_: null, { session }) => {
  await db.user.update({
    where: { id: session.userId },
    data: { accessToken: generateAccessToken() },
  })
  return null
})
