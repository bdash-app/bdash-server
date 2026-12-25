/**
 * @jest-environment node
 */
import { bearerChallenge } from "./resource"

beforeAll(() => {
  process.env.WEB_HOST = "https://bdash.example/"
})

test("tells a client without a token where to sign in", () => {
  expect(bearerChallenge(undefined)).toBe(
    'Bearer resource_metadata="https://bdash.example/.well-known/oauth-protected-resource/api/mcp", scope="search"'
  )
})

test("reports a rejected token as invalid", () => {
  expect(bearerChallenge("unknown")).toContain('error="invalid_token"')
})
