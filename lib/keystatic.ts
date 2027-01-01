/**
 * Where Keystatic saves edits:
 * - "local": straight to the files on disk. Development only, because this mode has no login.
 * - "github": commits to the repo after a GitHub login. Needs the KEYSTATIC_* variables in .env.example.
 */
export const KEYSTATIC_STORAGE =
  process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github" ? "github" : "local";

/** Without GitHub storage, /keystatic and its API are 404 outside development. */
export const KEYSTATIC_ENABLED =
  KEYSTATIC_STORAGE === "github" || process.env.NODE_ENV === "development";
