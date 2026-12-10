import { z } from "zod";

import { cleanMultiline, cleanText } from "../utils/sanitize.js";

/** Required single-line text: size-capped before cleaning, cleaned, then length-checked. */
export const text = (max, { required = true } = {}) => {
  const base = z
    .string()
    .max(max * 3, `Must be at most ${max} characters`)
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(required ? 1 : 0, "This field is required")
        .max(max, `Must be at most ${max} characters`),
    );
  return required ? base : base.optional();
};

export const multilineText = (max) =>
  z
    .string()
    .max(max * 3, `Must be at most ${max} characters`)
    .transform(cleanMultiline)
    .pipe(z.string().min(1, "This field is required").max(max, `Must be at most ${max} characters`));

/** List of plain-text lines; blanks are dropped. */
export const lines = ({ maxItems = 30, maxLength = 500 } = {}) =>
  z
    .array(z.string().max(maxLength * 3))
    .max(maxItems, `At most ${maxItems} items`)
    .transform((items) => items.map(cleanText).filter(Boolean))
    .pipe(z.array(z.string().max(maxLength, `Each item must be at most ${maxLength} characters`)));

/** Strict email: no whitespace/control characters, so it is safe inside a mailto: link. */
export const email = z
  .string()
  .max(254)
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.email("Must be a valid email address"));

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const slug = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug");

/** Multi-line text that may be empty. */
export const optionalMultiline = (max) =>
  z
    .string()
    .max(max * 3, `Must be at most ${max} characters`)
    .transform(cleanMultiline)
    .pipe(z.string().max(max, `Must be at most ${max} characters`));

/** Phone/WhatsApp number normalised to E.164 (+ and 8-15 digits). */
const phone = z
  .string()
  .max(40)
  .transform((value) => {
    const digits = value.replace(/[^\d+]/g, "");
    const normalised = digits.startsWith("+") ? `+${digits.slice(1).replace(/\+/g, "")}` : digits;
    return normalised;
  })
  .pipe(
    z
      .string()
      .regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +2349098808988")
      // Nigerian numbers are always +234 followed by 10 digits.
      .refine((value) => !value.startsWith("+234") || value.length === 14, "Invalid Nigerian number"),
  );

const webLink = z
  .string()
  .max(254)
  .transform((value) => value.trim())
  .pipe(
    z.string().refine((value) => {
      try {
        const { protocol } = new URL(value);
        return protocol === "https:" || protocol === "http:";
      } catch {
        return false;
      }
    }, "Must be a valid http(s) link"),
  );

/** A way to apply. The value rules depend on the type; nothing else gets through. */
export const contact = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("email"), value: email }),
  z.strictObject({ type: z.literal("phone"), value: phone }),
  z.strictObject({ type: z.literal("whatsapp"), value: phone }),
  z.strictObject({ type: z.literal("url"), value: webLink }),
]);
