/**
 * @jest-environment node
 */
import db from "db"
import { PrismaAdapter } from "./prismaAdapter"

jest.mock("db", () => ({
  $executeRaw: jest.fn(),
  oAuthRecord: { updateMany: jest.fn(), upsert: jest.fn() },
}))
jest.mock("oidc-provider", () => ({ errors: { InvalidGrant: class InvalidGrant extends Error {} } }))

const updateMany = db.oAuthRecord.updateMany as jest.Mock

test("consumes a record only while it is still unconsumed", async () => {
  updateMany.mockResolvedValue({ count: 1 })

  await new PrismaAdapter("RefreshToken").consume("token")

  expect(updateMany.mock.calls[0][0].where).toEqual({
    model: "RefreshToken",
    id: "token",
    consumedAt: null,
  })
})

test("rejects the exchange that loses the race to consume a record", async () => {
  updateMany.mockResolvedValue({ count: 0 })

  await expect(new PrismaAdapter("RefreshToken").consume("token")).rejects.toThrow(
    "RefreshToken already consumed"
  )
})

const executeRaw = db.$executeRaw as jest.Mock

test("deletes expired records when a sign-in starts", async () => {
  executeRaw.mockClear()

  await new PrismaAdapter("Interaction").upsert("uid", {}, 600)

  expect(executeRaw).toHaveBeenCalledTimes(1)
})

test("leaves expired records alone when other records are saved", async () => {
  executeRaw.mockClear()

  await new PrismaAdapter("AccessToken").upsert("token", {}, 3600)

  expect(executeRaw).not.toHaveBeenCalled()
})
