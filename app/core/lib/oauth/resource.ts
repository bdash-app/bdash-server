export const issuer = () => (process.env.WEB_HOST as string).replace(/\/$/, "")

export const mcpResource = () => `${issuer()}/api/mcp`

export const mcpScope = "search"

export const resourceMetadataUrl = () => `${issuer()}/.well-known/oauth-protected-resource/api/mcp`

export const bearerChallenge = (rejectedToken: string | undefined) => {
  const parameters = [`resource_metadata="${resourceMetadataUrl()}"`, `scope="${mcpScope}"`]
  if (rejectedToken) {
    parameters.unshift(`error="invalid_token"`)
  }
  return `Bearer ${parameters.join(", ")}`
}
