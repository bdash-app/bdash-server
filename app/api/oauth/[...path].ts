import { BlitzApiHandler } from "blitz"
import { getProvider } from "app/core/lib/oauth/provider"
import { issuer } from "app/core/lib/oauth/resource"

const metadataPath = "/.well-known/oauth-authorization-server"

const handler: BlitzApiHandler = async (req, res) => {
  const provider = await getProvider()
  const { host, protocol } = new URL(issuer())
  req.headers["x-forwarded-host"] = host
  req.headers["x-forwarded-proto"] = protocol.replace(":", "")
  if (new URL(req.url as string, issuer()).pathname.endsWith(metadataPath)) {
    req.url = metadataPath
  }
  await provider.callback()(req, res)
}

export const config = { api: { bodyParser: false, externalResolver: true } }

export default handler
