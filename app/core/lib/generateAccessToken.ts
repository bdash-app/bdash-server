import { randomBytes } from "crypto"

export const generateAccessToken = () => randomBytes(20).toString("hex")
