import { CategoryMetadata } from "./types";

/**
 * Urutan kanonikal baku kategori turnamen panahan tradisional FESPATI
 */
export const CANONICAL_CATEGORY_ORDER: readonly string[] = [
  "u-9-pa",
  "u-9-pi",
  "u-12-pa",
  "u-12-pi",
  "u-15-pa",
  "u-15-pi",
  "u-18-pa",
  "u-18-pi",
  "dewasa-pa",
  "dewasa-pi",
  "jemparingan-pa",
  "jemparingan-pi",
  "official",
];

function normalizeSlug(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

/**
 * Mengurutkan daftar kategori berdasarkan urutan kanonikal resmi
 */
export function sortCategoriesCanonically<T extends { slug?: string; name?: string }>(
  categories: T[]
): T[] {
  return [...categories].sort((a, b) => {
    const slugA = normalizeSlug(a.slug || a.name || "");
    const slugB = normalizeSlug(b.slug || b.name || "");

    const idxA = CANONICAL_CATEGORY_ORDER.findIndex((prefix) => slugA.includes(prefix));
    const idxB = CANONICAL_CATEGORY_ORDER.findIndex((prefix) => slugB.includes(prefix));

    const rankA = idxA !== -1 ? idxA : 999;
    const rankB = idxB !== -1 ? idxB : 999;

    if (rankA !== rankB) return rankA - rankB;
    return (a.name || "").localeCompare(b.name || "");
  });
}

/**
 * Mendapatkan label badge tampilan untuk kategori (termasuk tag eksibisi)
 */
export function getCategoryBadgeLabel(cat: CategoryMetadata): string {
  const parts: string[] = [cat.name];
  if (cat.isExhibition) {
    parts.push("[EKSIBISI]");
  }
  return parts.join(" ");
}
