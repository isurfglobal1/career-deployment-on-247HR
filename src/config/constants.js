export const JWT_ISSUER = "isurfglobal-api";
export const JWT_AUDIENCE = "isurfglobal-admin";

export const JOB_STATUS = Object.freeze({
  DRAFT: "draft",
  PUBLISHED: "published",
  EXPIRED: "expired",
});
export const JOB_STATUS_VALUES = Object.values(JOB_STATUS);

export const PUBLIC_CACHE_SECONDS = 30;

export const CONTACT_TYPE = Object.freeze({
  EMAIL: "email",
  PHONE: "phone",
  WHATSAPP: "whatsapp",
  URL: "url",
});
export const CONTACT_TYPE_VALUES = Object.values(CONTACT_TYPE);

/** Pinned jobs shown first. Capped so "always on page 1" stays true. */
export const MAX_PINNED_JOBS = 5;
