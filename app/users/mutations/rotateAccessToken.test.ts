/**
 * @jest-environment node
 */
import db from "db"
import rotateAccessToken from "./rotateAccessToken"

jest.mock("db", () => ({ user: { update: jest.fn() } }))

const update = db.user.update as jest.Mock

const signedInAs = (userId: number) => ({ session: { userId, $authorize: jest.fn() } } as any)

beforeEach(() => update.mockReset())

test("replaces the access token of the signed-in user with a new random one", async () => {
  await rotateAccessToken(null, signedInAs(1))
  await rotateAccessToken(null, signedInAs(1))

  const [first, second] = update.mock.calls.map(([args]) => args)
  expect(first.where).toEqual({ id: 1 })
  expect(first.data.accessToken).toMatch(/^[0-9a-f]{40}$/)
  expect(second.data.accessToken).not.toEqual(first.data.accessToken)
})

test("does not return the new token in the mutation response", async () => {
  await expect(rotateAccessToken(null, signedInAs(1))).resolves.toBeNull()
})

test("rejects a request without a session", async () => {
  const ctx = {
    session: {
      $authorize: () => {
        throw new Error("Unauthenticated")
      },
    },
  } as any

  await expect(async () => rotateAccessToken(null, ctx)).rejects.toThrow("Unauthenticated")
  expect(update).not.toHaveBeenCalled()
})
