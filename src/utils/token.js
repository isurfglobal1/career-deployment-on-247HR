import jwt from "jsonwebtoken";

import { JWT_AUDIENCE, JWT_ISSUER } from "../config/constants.js";
import { env } from "../config/env.js";

const ALGORITHM = "HS256";

export function signAccessToken({ userId, tokenVersion }) {
  return jwt.sign({ tv: tokenVersion }, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    subject: String(userId),
  });
}

/** Throws a jsonwebtoken error if the token is invalid or expired. */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    algorithms: [ALGORITHM], // pinned: rejects "none" and algorithm-confusion tokens
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

export const decodeExpiry = (token) => jwt.decode(token)?.exp ?? null;
