// DATA LAYER for admin users. Only place that touches the User model.
import { User } from "../models/User.js";

const toDto = (doc) =>
  doc ? { id: String(doc._id), email: doc.email, tokenVersion: doc.tokenVersion, passwordHash: doc.passwordHash } : null;

/** Includes passwordHash (needed for login verification only). */
export const findByEmailWithSecret = async (email) =>
  toDto(await User.findOne({ email }).select("+passwordHash").lean());

export const findById = async (id) => toDto(await User.findById(id).lean());

/** Creates the user, or resets the password of an existing one (which also revokes old tokens). */
export const upsertWithPassword = async (email, passwordHash) =>
  toDto(
    await User.findOneAndUpdate(
      { email },
      { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
      .select("+passwordHash")
      .lean(),
  );
