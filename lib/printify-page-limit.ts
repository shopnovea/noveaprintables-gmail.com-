/** How many 50-product pages of the owner's Printify shop (or media library)
 * a scan may read before giving up. The shop passed 500 products on
 * 2026-12-16 when older products got their own cost records; scans capped at
 * 10 pages then failed. One shared, generous cap (5,000 products) keeps every
 * check working as the catalog grows; scans still stop at Printify's last page. */
export const MAX_PRINTIFY_PAGES = 100;
