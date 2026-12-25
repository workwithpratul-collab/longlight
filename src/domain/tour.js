// The two show homes you can walk through, and where you stand in each room.
// Positions are metres inside the home: u along its long side, v in from the front.

/** @typedef {{id:string, name:string, at:[number,number], look:[number,number], hours:number[], to:string[]}} Room */
/** @typedef {{home:string, beds:2|3, origin:[number,number], turn:[1|-1, 1|-1], rooms:Room[]}} Tour */

/** The hours a living room was photographed at, in words. @type {Record<number,string>} */
export const HOUR_NAMES = { 440: "Morning", 540: "Morning", 1005: "Evening", 1095: "Night" };

/** @type {Tour[]} */
export const TOURS = [
  {
    home: "701",
    beds: 3,
    origin: [8, 10],
    turn: [1, 1],
    rooms: [
      { id: "living", name: "Living room", at: [4.45, 4.55], look: [1.3, 0.9], hours: [540, 1005, 1095], to: ["kitchen", "balcony", "bed1"] }, // prettier-ignore
      { id: "kitchen", name: "Kitchen", at: [4.95, 7.05], look: [1.6, 8.6], hours: [900], to: ["living", "bath"] }, // prettier-ignore
      { id: "bed1", name: "Main bedroom", at: [8.75, 1.15], look: [7.9, 4], hours: [1005], to: ["living", "bed2"] }, // prettier-ignore
      { id: "bed2", name: "Second bedroom", at: [11.95, 1.15], look: [11.2, 4], hours: [720], to: ["bed1", "bed3"] }, // prettier-ignore
      { id: "bed3", name: "Third bedroom", at: [14.95, 1.15], look: [14.3, 4], hours: [540], to: ["bed2"] }, // prettier-ignore
      { id: "bath", name: "Bathroom", at: [8.35, 7.75], look: [7.4, 9.6], hours: [1055], to: ["kitchen", "living"] }, // prettier-ignore
      { id: "balcony", name: "Balcony", at: [0.15, -1], look: [-6, -5], hours: [1030], to: ["living"] }, // prettier-ignore
    ],
  },
  {
    home: "703",
    beds: 2,
    origin: [40, 30],
    turn: [-1, -1],
    rooms: [
      { id: "living", name: "Living room", at: [4.55, 4.55], look: [1.3, 0.9], hours: [440, 1005, 1095], to: ["kitchen", "balcony", "bed1"] }, // prettier-ignore
      { id: "kitchen", name: "Kitchen", at: [5.1, 7.05], look: [1.6, 8.6], hours: [540], to: ["living", "bath"] }, // prettier-ignore
      { id: "bed1", name: "Main bedroom", at: [9.9, 1.1], look: [8.6, 4], hours: [440], to: ["living", "bed2"] }, // prettier-ignore
      { id: "bed2", name: "Second bedroom", at: [14.4, 1.1], look: [13.2, 4], hours: [540], to: ["bed1"] }, // prettier-ignore
      { id: "bath", name: "Bathroom", at: [8.65, 7.75], look: [7.6, 9.6], hours: [1055], to: ["kitchen", "living"] }, // prettier-ignore
      { id: "balcony", name: "Balcony", at: [0.15, -1], look: [-6, -5], hours: [440], to: ["living"] }, // prettier-ignore
    ],
  },
];

/** The hour each show home is entered at: the light it is chosen for. @type {Record<string, number>} */
export const ENTRY = { 701: 1005, 703: 440 };

/** The show home with the same plan. @param {number} beds */
export const tourFor = (beds) => TOURS.find((t) => t.beds === beds) ?? TOURS[0];

/** From metres inside a home to metres in the township. @param {Tour} tour @param {[number,number]} p @returns {[number,number]} */
export const toWorld = (tour, [u, v]) => [
  tour.origin[0] + tour.turn[0] * u,
  tour.origin[1] + tour.turn[1] * v,
];
