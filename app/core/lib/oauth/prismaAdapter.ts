import db, { OAuthRecord } from "db"

type Payload = Record<string, any>

const toPayload = (record: OAuthRecord | null): Payload | undefined => {
  if (!record || (record.expiresAt && record.expiresAt < new Date())) {
    return undefined
  }
  return {
    ...JSON.parse(record.payload),
    ...(record.consumedAt ? { consumed: Math.floor(record.consumedAt.getTime() / 1000) } : {}),
  }
}

const deleteExpiredRecords = () =>
  db.$executeRaw`DELETE FROM OAuthRecord WHERE expiresAt < ${new Date()} LIMIT 1000`

export class PrismaAdapter {
  constructor(private model: string) {}

  async upsert(id: string, payload: Payload, expiresIn?: number) {
    if (this.model === "Interaction") {
      await deleteExpiredRecords()
    }
    const data = {
      payload: JSON.stringify(payload),
      grantId: payload.grantId ?? null,
      uid: payload.uid ?? null,
      expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000) : null,
    }
    await db.oAuthRecord.upsert({
      where: { model_id: { model: this.model, id } },
      create: { model: this.model, id, ...data },
      update: data,
    })
  }

  async find(id: string) {
    return toPayload(
      await db.oAuthRecord.findUnique({ where: { model_id: { model: this.model, id } } })
    )
  }

  async findByUid(uid: string) {
    return toPayload(await db.oAuthRecord.findFirst({ where: { model: this.model, uid } }))
  }

  async findByUserCode() {
    return undefined
  }

  async consume(id: string) {
    const { count } = await db.oAuthRecord.updateMany({
      where: { model: this.model, id, consumedAt: null },
      data: { consumedAt: new Date() },
    })
    if (count === 0) {
      const { errors } = await import("oidc-provider")
      throw new errors.InvalidGrant(`${this.model} already consumed`)
    }
  }

  async destroy(id: string) {
    await db.oAuthRecord.deleteMany({ where: { model: this.model, id } })
  }

  async revokeByGrantId(grantId: string) {
    await db.oAuthRecord.deleteMany({ where: { model: this.model, grantId } })
  }
}
