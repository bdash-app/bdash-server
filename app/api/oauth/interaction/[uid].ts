import { createHmac, timingSafeEqual } from "crypto"
import { BlitzApiHandler, getSession } from "blitz"
import db from "db"
import { getProvider } from "app/core/lib/oauth/provider"
import { mcpResource, mcpScope } from "app/core/lib/oauth/resource"
import { renderConsentPage } from "app/core/lib/oauth/consentPage"

const sign = (interactionUid: string, userId: number) =>
  createHmac("sha256", process.env.SESSION_SECRET_KEY as string)
    .update(`consent:${interactionUid}:${userId}`)
    .digest("hex")

const isSignatureValid = (signature: string, interactionUid: string, userId: number) => {
  const expected = Buffer.from(sign(interactionUid, userId))
  const actual = Buffer.from(signature)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

const handler: BlitzApiHandler = async (req, res) => {
  res.setHeader("Cache-Control", "no-store")
  res.setHeader("X-Frame-Options", "DENY")
  res.setHeader("Content-Security-Policy", "frame-ancestors 'none'")

  const provider = await getProvider()
  let interaction
  try {
    interaction = await provider.interactionDetails(req, res)
  } catch {
    res.status(400).send("This sign-in request has expired. Start again from your application.")
    return
  }

  if (req.method === "GET") {
    const session = await getSession(req, res)
    const user = session.userId ? await db.user.findUnique({ where: { id: session.userId } }) : null
    if (!user) {
      const returnPath = `/api/oauth/interaction/${interaction.uid}`
      res.redirect(`/api/auth/google?redirectUrl=${encodeURIComponent(returnPath)}`)
      return
    }
    const clientId = interaction.params.client_id as string
    const client = await provider.Client.find(clientId)
    res.setHeader("Content-Type", "text/html; charset=utf-8")
    res.status(200).send(
      renderConsentPage({
        clientName: client.clientName ?? clientId,
        clientId,
        redirectUri: interaction.params.redirect_uri as string,
        userEmail: user.email,
        userId: user.id,
        signature: sign(interaction.uid, user.id),
      })
    )
    return
  }

  if (req.method !== "POST") {
    res.status(405).end()
    return
  }

  const userId = Number(req.body.userId)
  if (!isSignatureValid(String(req.body.signature), interaction.uid, userId)) {
    res.status(403).end()
    return
  }

  if (req.body.decision !== "allow") {
    await provider.interactionFinished(req, res, {
      error: "access_denied",
      error_description: "The user denied the request",
    })
    return
  }

  const accountId = String(userId)
  const grant = new provider.Grant({ accountId, clientId: interaction.params.client_id as string })
  grant.addResourceScope(mcpResource(), mcpScope)
  const requestedOidcScopes = String(interaction.params.scope)
    .split(" ")
    .filter((scope) => scope === "openid" || scope === "offline_access")
  if (requestedOidcScopes.length > 0) {
    grant.addOIDCScope(requestedOidcScopes.join(" "))
  }
  await provider.interactionFinished(req, res, {
    login: { accountId, remember: false },
    consent: { grantId: await grant.save() },
  })
}

export default handler
