# Longlight

A concept website for property launches: drop through the clouds to a tower, turn it in your hand, lift it open floor by floor, and walk through a home in the light you live by.

**Live:** https://workwithpratul-collab.github.io/longlight/

## See it
1. In VS Code, open this folder.
2. Terminal > New Terminal, then `npm install` (once).
3. `npm run dev`, and open the "Local" address. Live Server can't run this project.
4. For a phone on the same Wi-Fi: `npm run dev -- --host`, and open the "Network" address.

## Where things are
| Folder | What |
|---|---|
| `src/domain` | Sun, homes, plots, the walk-through homes, the enquiry message |
| `src/scene` | The cameras, the pictures and the 360° rooms |
| `src/ui` | The opening, the building, floors and homes, walking inside, the 48 homes, plots |
| `public` | The finished pictures and films |
| `render/model` | The Blender model and tools that made them |

## Checks
`npm run check`, then `npm run test:browser`.

## Before real use
- Homes, prices, plots and enquiries are samples. The page says so; keep that until they are real.
- Add your WhatsApp number in `src/config.js`, or the button copies the enquiry instead.
- Set `IS_DEMO` to `false` only for a real, registered project.

## Publishing
Every push to `main` runs all checks, then puts the site live if they pass. To go back: `git revert <commit>`, then push.

## Credits
- Motion: GSAP (standard no-charge licence) and Lenis (MIT).
- Font: IBM Plex Sans, SIL Open Font License.
- Furniture: Glam Velvet Sofa © Wayfair, LLC, and Diffuse Transmission Plant © Darmstadt Graphics Group GmbH, both CC BY 4.0, recoloured or resized. Iridescent Dish with Olives © Wayfair, LLC, CC BY 4.0. Car Concept © Darmstadt Graphics Group GmbH, CC BY 4.0, repainted. Sheen Chair and Glass Vase with Flowers are public domain (CC0). All from the Khronos glTF Sample Assets.
- Everything else in the pictures was modelled for this project.
