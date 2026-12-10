import * as userRepository from "../repositories/userRepository.js";
import { unauthorized } from "../utils/AppError.js";
import { getDummyHash, verifyPassword } from "../utils/password.js";
import { decodeExpiry, signAccessToken, verifyAccessToken } from "../utils/token.js";

const INVALID_CREDENTIALS = "Invalid email or password";

export async function login({ email, password }) {
  const user = await userRepository.findByEmailWithSecret(email);
  // Always run a hash comparison so unknown emails take as long as wrong passwords.
  const valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !valid) throw unauthorized(INVALID_CREDENTIALS, "INVALID_CREDENTIALS");

  const token = signAccessToken({ userId: user.id, tokenVersion: user.tokenVersion });
  return { token, expiresAt: decodeExpiry(token) * 1000, user: { email: user.email } };
}

/** Resolves a bearer token to the admin user, or throws a 401. */
export async function authenticate(token) {
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    throw error.name === "TokenExpiredError"
      ? unauthorized("Your session has expired. Please sign in again.", "TOKEN_EXPIRED")
      : unauthorized("Invalid authentication token", "INVALID_TOKEN");
  }

  const user = await userRepository.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tv) {
    throw unauthorized("Your session is no longer valid. Please sign in again.", "INVALID_TOKEN");
  }
  return { id: user.id, email: user.email };
}
