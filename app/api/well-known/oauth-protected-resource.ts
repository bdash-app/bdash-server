import { BlitzApiHandler } from "blitz"
import { issuer, mcpResource, mcpScope } from "app/core/lib/oauth/resource"

const handler: BlitzApiHandler = async (_req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*")
  res.status(200).json({
    resource: mcpResource(),
    authorization_servers: [issuer()],
    scopes_supported: [mcpScope],
    bearer_methods_supported: ["header"],
    resource_name: "Bdash Server",
  })
}

export default handler
