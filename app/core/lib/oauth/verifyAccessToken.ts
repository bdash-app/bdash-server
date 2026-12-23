import db from "db"
import { getProvider } from "./provider"
import { mcpResource, mcpScope } from "./resource"

export const verifyOAuthAccessToken = async (value: string) => {
  const provider = await getProvider()
  const token = await provider.AccessToken.find(value)
  if (!token || token.aud !== mcpResource() || !token.scopes.has(mcpScope)) {
    return null
  }
  return db.user.findUnique({ where: { id: Number(token.accountId) } })
}
