import { test } from "node:test";
import assert from "node:assert/strict";
import { dictionary } from "../src/lib/i18n";

const locales = ["fa", "prs", "ps", "ar"] as const;

function walk(prefix: string, enValue: unknown, localeValue: unknown, locale: string, errors: string[]) {
  if (typeof enValue === "string") {
    if (typeof localeValue !== "string") {
      errors.push(`${locale}: missing string at ${prefix}`);
      return;
    }
    if (localeValue === enValue) {
      errors.push(`${locale}: English placeholder at ${prefix} = ${JSON.stringify(enValue)}`);
    }
    return;
  }
  if (typeof enValue !== "object" || enValue === null) {
    return;
  }
  const enObj = enValue as Record<string, unknown>;
  const locObj = (localeValue && typeof localeValue === "object" ? localeValue : {}) as Record<string, unknown>;
  for (const key of Object.keys(enObj)) {
    walk(prefix ? `${prefix}.${key}` : key, enObj[key], locObj[key], locale, errors);
  }
  for (const key of Object.keys(locObj)) {
    if (!(key in enObj)) {
      errors.push(`${locale}: extra key at ${prefix ? `${prefix}.${key}` : key}`);
    }
  }
}

test("every non-English locale matches the English key set with no English placeholders", () => {
  const en = dictionary.en;
  const errors: string[] = [];
  for (const locale of locales) {
    walk("", en, (dictionary as Record<string, unknown>)[locale], locale, errors);
  }
  assert.deepEqual(errors, [], errors.join("\n"));
});

test("all locales are present in the dictionary", () => {
  for (const locale of ["en", ...locales]) {
    assert.ok((dictionary as Record<string, unknown>)[locale], `missing locale ${locale}`);
  }
});
