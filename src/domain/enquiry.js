/** @typedef {import("./homes.js").Home} Home */
/** @typedef {{light?:string, visit?:{day:string, time:string}}} Wish */

/**
 * What the buyer sends, and so what the sales team reads first.
 * @param {Home} home
 * @param {Wish} [wish]
 */
export function enquiryText(home, wish = {}) {
  return [
    `Hi, I'm interested in home ${home.id} at Longlight.`,
    `Floor ${home.floor}, ${home.beds} bedrooms, ${home.areaSqft} sq ft, balcony facing ${home.facing}.`,
    `Listed at ₹${home.priceLakh} lakh.`,
    ...(wish.light ? [`I'm looking for: ${wish.light.toLowerCase()}.`] : []),
    wish.visit
      ? `Can I visit on ${wish.visit.day} at ${wish.visit.time}, to see that light?`
      : "Can I book a visit?",
  ].join("\n");
}

/**
 * @param {string} phone country code and number; spaces, + and - are fine
 * @param {Home} home
 * @param {Wish} [wish]
 * @returns {string|null} null when the number is missing or not usable
 */
export function whatsappLink(phone, home, wish) {
  const digits = phone.replace(/[\s+()-]/g, "");
  if (!/^[1-9]\d{9,14}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(enquiryText(home, wish))}`;
}
