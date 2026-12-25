import type { SavedRecipe } from "@/lib/types";

// Keep the encoded payload well under common URL length limits (~8k chars in
// most browsers/servers) so a copied link always works when pasted anywhere.
export const SHARE_RECIPE_MAX_LENGTH = 6000;

function toBase64Url(json: string): string {
  const base64 = btoa(unescape(encodeURIComponent(json)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return decodeURIComponent(escape(atob(padded)));
}

/**
 * Encodes a recipe into a compact, URL-safe string for sharing via a link
 * (e.g. `/clean#r=<encoded>`) instead of a `.cleanmysheet.json` download.
 * Returns null if the recipe is too large to fit safely in a URL.
 */
export function encodeShareRecipe(saved: SavedRecipe): string | null {
  try {
    const json = JSON.stringify(saved);
    const encoded = toBase64Url(json);
    return encoded.length <= SHARE_RECIPE_MAX_LENGTH ? encoded : null;
  } catch {
    return null;
  }
}

/**
 * Decodes a share-link payload back into recipe JSON text, suitable for
 * passing straight into `importRecipeText`. Returns null if it can't be
 * decoded (corrupted link, wrong format, etc.).
 */
export function decodeShareRecipe(encoded: string): string | null {
  try {
    const json = fromBase64Url(encoded);
    JSON.parse(json);
    return json;
  } catch {
    return null;
  }
}
