/**
 * One place for the store's public contact details. Google Merchant Center
 * checks that these match what the site shows, so every page reads from here.
 * Phone and mailing address stay empty (and hidden) until the owner adds them.
 */
export const BUSINESS = {
  name: "NOVÉA ODELIS",
  email: "noveaprintables@gmail.com",
  replyTime: "within 1–2 business days",
  location: "Massachusetts, USA",
  phone: "(413) 575-6773",
  mailingAddress: "27 Stockbridge St, Hadley, MA 01035",
};

/** Plain delivery estimates shown before checkout. */
export const DELIVERY = {
  make: "2–7 business days",
  ship: "3–8 business days",
};

export const FIRST_ORDER_TERMS =
  "10% off your first order on eligible items, including everything in your cart. You'll see the discount on the checkout page before you pay. Not available on rugs, pet beds, the mouse pad, bulk orders or a few other items.";
/** Owner 1/2: pet beds keep their low price, so the first-order 10% isn't taken off them. */
export const noFirstOrderDiscount = (title: string) => /\bpet beds?\b/i.test(title);
