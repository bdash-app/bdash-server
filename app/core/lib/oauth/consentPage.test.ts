/**
 * @jest-environment node
 */
import { renderConsentPage } from "./consentPage"

const page = {
  clientName: "Example",
  clientId: "https://client.example/metadata.json",
  redirectUri: "https://client.example/callback",
  userEmail: "user@example.com",
  userId: 1,
  signature: "signature",
}

test("shows who published the application and where it redirects to", () => {
  const html = renderConsentPage({ ...page, redirectUri: "https://other.example/callback" })

  expect(html).toContain("<dd>client.example</dd>")
  expect(html).toContain("<dd>other.example</dd>")
})

test("does not render markup from the client metadata", () => {
  const html = renderConsentPage({ ...page, clientName: `<script>alert("x")</script>` })

  expect(html).not.toContain("<script>")
})

test("warns only when the application redirects to the user's own computer", () => {
  expect(renderConsentPage(page)).not.toContain('class="warning"')
  expect(renderConsentPage({ ...page, redirectUri: "http://localhost:4000/callback" })).toContain(
    'class="warning"'
  )
})
