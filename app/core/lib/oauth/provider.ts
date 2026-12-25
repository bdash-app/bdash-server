import { generateKeyPairSync } from "crypto"
import db from "db"
import { PrismaAdapter } from "./prismaAdapter"
import { issuer, mcpResource, mcpScope } from "./resource"

const minutes = 60
const days = 24 * 60 * minutes

const perProcessIdTokenSigningKey = () =>
  (generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey as any).export({ format: "jwk" })

const createProvider = async () => {
  const { default: Provider, interactionPolicy, errors } = await import("oidc-provider")

  const policy = interactionPolicy.base()
  policy
    .get("login")
    .checks.add(
      new interactionPolicy.Check(
        "current_bdash_user",
        "the signed-in Bdash user has to approve each authorization",
        (ctx: any) => !ctx.oidc.result?.login
      )
    )

  const provider = new Provider(issuer(), {
    adapter: PrismaAdapter,
    jwks: { keys: [perProcessIdTokenSigningKey()] },
    cookies: { keys: [process.env.SESSION_SECRET_KEY] },
    routes: {
      authorization: "/api/oauth/auth",
      token: "/api/oauth/token",
      jwks: "/api/oauth/jwks",
      revocation: "/api/oauth/revoke",
    },
    scopes: ["offline_access"],
    responseTypes: ["code"],
    clientAuthMethods: ["none"],
    pkce: { required: () => true },
    features: {
      clientIdMetadataDocument: { enabled: true, ack: "draft-03" },
      devInteractions: { enabled: false },
      dPoP: { enabled: false },
      pushedAuthorizationRequests: { enabled: false },
      revocation: { enabled: true },
      rpInitiatedLogout: { enabled: false },
      userinfo: { enabled: false },
      resourceIndicators: {
        enabled: true,
        defaultResource: () => mcpResource(),
        useGrantedResource: () => true,
        getResourceServerInfo: (_ctx: any, resource: string) => {
          if (resource !== mcpResource()) {
            throw new errors.InvalidTarget()
          }
          return {
            scope: mcpScope,
            audience: resource,
            accessTokenFormat: "opaque",
            accessTokenTTL: 60 * minutes,
          }
        },
      },
    },
    interactions: {
      policy,
      url: (_ctx: any, interaction: { uid: string }) => `/api/oauth/interaction/${interaction.uid}`,
    },
    ttl: {
      Interaction: 10 * minutes,
      Session: 10 * minutes,
      Grant: 30 * days,
      RefreshToken: 30 * days,
    },
    issueRefreshToken: (_ctx: any, client: any) => client.grantTypeAllowed("refresh_token"),
    expiresWithSession: () => false,
    loadExistingGrant: (ctx: any) => {
      const grantId = ctx.oidc.result?.consent?.grantId
      return grantId ? ctx.oidc.provider.Grant.find(grantId) : undefined
    },
    findAccount: async (_ctx: any, id: string) => {
      const user = await db.user.findUnique({ where: { id: Number(id) } })
      return user ? { accountId: id, claims: () => ({ sub: id }) } : undefined
    },
  })
  provider.proxy = true
  return provider
}

let provider: ReturnType<typeof createProvider> | undefined

export const getProvider = () => (provider ??= createProvider())
