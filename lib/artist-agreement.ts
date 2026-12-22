/** NOVÉA ODELIS Artist Agreement (owner, 12/21: share of sales; artists'
 * pictures may also be free coloring pages). Changing any wording means a
 * new AGREEMENT_VERSION so every signed submission keeps the exact text it
 * was signed under. */
export const AGREEMENT_VERSION = "2026-12-21.3"; // .2: 5% of sale price, at least $1; .3: color designs too (owner, 12/21)
export const ARTIST_SHARE = "5% of the sale price (at least $1.00)";
export const PAYOUT_MINIMUM = "$10";

export const AGREEMENT: Array<{ h: string; p: string[] }> = [
  { h: "1. Who this is between", p: [
    "This agreement is between you (the \"Artist\") and NOVÉA ODELIS (\"NOVÉA\", \"we\"), the online shop at noveaodelis.com. It applies to each picture you send us through the Submit Your Art page, whether it is black-and-white line art for coloring or a finished color design.",
    "You must be at least 18 years old and live in the United States to take part.",
  ] },
  { h: "2. Your picture must be yours", p: [
    "You promise that each picture you send was drawn by you, is your own original work, and is not traced or copied from anyone else's work or made with AI image tools.",
    "You promise it does not include anyone else's characters, logos, brands, or photos of real people, and that you haven't given anyone else exclusive rights to it.",
    "If someone claims your picture copies their work, we may take it down right away, and you agree to be responsible for any costs that come from that claim.",
  ] },
  { h: "3. We review every picture", p: [
    "We may accept or decline any picture for any reason, and sending a picture doesn't mean we will use it. If we decline it, we will delete your file within 30 days. We'll email you either way.",
  ] },
  { h: "4. What we may do with an accepted picture", p: [
    "You keep the copyright. You give NOVÉA a non-exclusive, worldwide right to use the picture for as long as this agreement lasts, to:",
    "• for line art: offer it as a free coloring page that people can download, print and color for personal use, and let customers color it online at noveaodelis.com and put it on products they buy (mugs, shirts, ornaments, totes and more);",
    "• for color designs: offer it as a ready-made design that customers put on products they buy, with or without their own added text;",
    "• show it, and products made with it, on our website, in emails and on social media; and",
    "• make small changes so it works for coloring and printing, such as closing outlines, cleaning up lines, resizing or cropping.",
    "\"Non-exclusive\" means you are free to sell or share the same picture anywhere else.",
  ] },
  { h: "5. Credit", p: [
    "When we use your picture, we'll credit you by the name you give us (or keep you anonymous if you ask).",
  ] },
  { h: "6. How you get paid", p: [
    "Pay applies only to pictures we accept. For each item sold on noveaodelis.com that uses your accepted picture, you earn 5% of the item's sale price, and never less than $1.00 per item, whatever colors the customer chose.",
    "The sale price is what the customer paid for that item, before sales tax and not counting any faster shipping they chose. If an item was discounted (for example, a bulk order), the discounted price is used, but you still earn at least $1.00.",
    "Free downloads and online coloring do not earn money. Orders that are refunded or cancelled don't count.",
    `We pay within 30 days after the end of each calendar quarter (March, June, September, December) by PayPal, Venmo or check, once you are owed at least ${PAYOUT_MINIMUM}. Smaller amounts carry over to the next quarter. You can ask us for a list of your sales at any time.`,
    "You are responsible for your own taxes. We may ask for a W-9 form before paying you if U.S. tax rules require it.",
  ] },
  { h: "7. Ending the agreement", p: [
    "Either of us can end this agreement for any picture by email with 30 days' notice. After it ends, we will stop offering that picture as a coloring page and on new orders within 30 days. Orders already placed may still be made, and we'll still pay you what you earned.",
  ] },
  { h: "8. Other terms", p: [
    "This agreement doesn't make you an employee, partner or agent of NOVÉA. Massachusetts law applies. If any part of it can't be enforced, the rest still applies.",
    "We may update this agreement for future submissions. Pictures you already sent stay under the version you signed unless you agree to a new one in writing.",
  ] },
  { h: "9. Signing", p: [
    "When you tick \"I agree\" and type your full name on the Submit Your Art page, that counts as your signature. We'll email you a copy for your records.",
  ] },
];

export function agreementText(): string {
  return `NOVÉA ODELIS Artist Agreement (version ${AGREEMENT_VERSION})\n\n` +
    AGREEMENT.map(s => s.h + "\n" + s.p.join("\n")).join("\n\n");
}
