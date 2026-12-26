# Decisions

Newest last. Add one when a choice would be expensive to undo. Change of mind: add a new entry and mark the old one "Replaced by".

| # | Decision | Why | Cost we accept |
|---|---|---|---|
| 1 | The idea is **sunlight**. One time control drives the whole site. | Selectors and beautiful renders already exist. Studied sites filter homes by size and price; none described choosing by light. | Sun data must be right, so it is calculated and tested. |
| 2 | Name: Longlight | Evening light, long shadows. Easy in India and abroad. A quick search found no property project using it. That isn't a trademark check. | Check properly before any commercial use. |
| 3 | The model is drawn in code, in an architect's-model style | No 3D artist needed, tiny download, exact, tappable. | Not photoreal. The film carries realism. |
| 4 | The film uses the model's own camera, through guide frames | The last film frame can dissolve into the tappable model without a jump. | AI results that drift from the guide must be rejected. |
| 5 | Canvas 2D, not Three.js, for the township | One fixed camera doesn't need WebGL. | A free-moving camera would need a rebuild. Reconsider for the dollhouse in phase 3. |
| 6 | Plain JavaScript with checked JSDoc types | Pratul can read every file. Type checking without a new language. | Slightly wordy comments. |
| 7 | GSAP and Lenis for scroll | Both free to use, already known. | Loaded only when the film is built. |
| 8 | Palette from Sanzo Wada, combination 329 | A real published combination, and unlike navy and gold or beige and green. | Lamp yellow is never used for text on white; it is too pale to read. |
| 9 | One type family, Anek (Latin and Devanagari) | Made by an Indian foundry, matched Hindi, and it stretches, which the idea uses. | Devanagari is 726 KB, so subset it before using much Hindi. |
| 10 | No backend in the demo | It shows the idea clearly without one. | The builder view uses sample enquiries and says so. |
| 11 | Lead with "your light on your floor", not with the time slider | A video from @genz.webdeveloper shows a real estate site with a day-to-night slider. | Sharpens decision 1. The slider stays as a tool. |
| 12 | The floor opens inside our drawn model, not in a rendered video | It works for every home and every minute. A video shows one home at one time. | Simpler furniture and materials. |
| 13 | The film is five AI photographs grown into each other in the browser, not a video | The stages lined up within 2 pixels. About 1 MB instead of 9, sharp at any speed, runs backwards too. | A shader that needs care. Falls back to a still picture. |
| 14 | The drawn model stands in the photographed landscape | The photos were made from the model's own guide frames, so both share one camera. The land is relit for the chosen hour. | The land's light is a look. Only the model's shadows are calculated. |
| 15 | GSAP removed. Replaces part of 7 | Scroll position drives everything directly; it had nothing left to do. | None. |
| 16 | "Sun" means light that really strikes the wall, not grazing light | In June, noon sun only skims the north side. Nobody would call that sunny. | Hours are slightly shorter than a strict calculation. |
| 17 | The Vastu filter is left out for now | Rules differ between families and advisers, so a wrong label costs trust. Facing is shown for every home and plot. | Add it when a client gives their own rules. |
| 18 | The whole place is a real 3D model, rendered in Blender. Replaces 3, 5, 12, 13 and 14 | The drawn model looked pasted onto the photo. One model now makes every picture, so nothing changes style. | Changing the building means rendering again, which takes hours. |
| 19 | The flight is about 37 full renders; the frames between are rebuilt from exact depth | 180 smooth frames without 180 long renders. Measured 3 to 7 times closer to a true render than a fade, in the rough test. | Thin edges close to the camera can show small faults. |
| 20 | December is the default month, and all pictures show 24 December | Low winter sun reaches deep into rooms. June and March still change the calculated hours. | The page says so when another month is chosen. |
| 21 | Clouds come from our own small renderer, not an AI video | Google Flow's clip carried a watermark and barely moved. | One more tool to keep: `render/cloud.c`. |
| 22 | The opening is one real film. Replaces 13 and the scroll-driven flight | 180 separate pictures stuttered while scrolling. A film is smooth on every phone and starts sooner. | It can't be scrubbed. It can be skipped. |
| 23 | Blue Hour Mineral and IBM Plex Sans. Replace 8 and 9 | Pratul's choice after seeing the purple version. Blue is the only highlight that stays clear on the tower by day and night. | None. |
| 24 | Floors lift off instead of fading. Replaces part of 18 | A fade looked like two photos. One continuous shot shows where the home is. | Twelve films for each screen shape, loaded only when needed. |
| 25 | Two homes can be walked through in 360°, with real distances behind each picture | Moving past furniture feels like walking. A fade between two photos doesn't. | Each room is a render of about 7 minutes. Other homes point to the one with their plan. |
| 26 | Rendering moved to Pratul's graphics card | About seven times faster, same result. | His laptop has to stay awake. |
| 27 | The double-click copy was removed | Films and 360° rooms need a real address, and there is one now. | Use the live link, or `npm run dev`. |
| 28 | GSAP 3.15 and Lenis 1.3 are back. Replaces 15 | Version 3 has springs, a turning building and long scroll scenes. Both are free to use on client work. | About 45 KB more code. |
| 29 | Nothing plays until Explore is pressed. Replaces the self-starting film in 22 | Pratul: "the site moves on itself. I do not want that." | One more press before the building. |
| 30 | The building is real pictures from 144 sides, in four lights, not a live 3D model | It keeps the full quality of the renders on any phone. | About 10 MB for each light, fetched only when the building or that light is reached. |
| 31 | The page shows only the building. Floors are chosen on it: point on a laptop, hold and slide on a phone. Replaces 11's slider and the floor list | Panels hid the best thing on the page. | It has to be shown once. Hidden buttons do the same job for keyboards and screen readers. |
| 32 | Light is one small menu with five choices | People think in "morning sun", not in minutes. | The hour can't be dragged freely any more. The 48 homes section moves it instead. |
| 33 | Header links appear when the pointer is near them, plus a menu button that always shows | Pratul's request. The button keeps the links findable, and is the only way on a phone. | None. |
| 34 | A warm yellow joins the palette, for sunlight and lit windows only | The page is about sun, and blue can't mean both "chosen" and "sunny". | One more colour to guard. |
| 35 | On short phones the windows in the 48 homes wall can be 32px high, below our 44px | All 12 floors have to be seen at once for the sun to make sense. Above the 24px WCAG 2.2 asks for. | Slightly harder to hit. The building itself is the easier way. |

## Iterations

Record each feedback round here: date, what changed, what was learned.

- 2026-12-23: Foundation. Sun, homes, enquiry and model working on phone and desktop.
- 2026-12-23: Six reference videos studied. Added the opening floor, calculated sun inside the home, and "back to the township". Learned that the slider alone is not new.
- 2026-12-24, overnight: phases 1 to 5 built and phase 6 prepared, with design choices made by Claude. Pratul has not reviewed them yet. Learned: giving the image tool a drawn guide and then editing one approved picture keeps every stage aligned.
- 2026-12-24: Pratul rejected the drawn model ("not on the ground"). Rebuilt everything in real 3D. Learned: agree the look with one finished picture before building on it.
- 2026-12-25: Pratul's review of version 1: motion stuttered, purple looked cheap, all clouds were golden, the opening floor was only a fade, and homes should be explorable. Version 2 answers each one. Learned: test the opening as a short clip and get a yes before building the rest.
- 2026-12-26: Pratul's review of version 2: too many boxes, the site moved by itself, homes and plots looked plain, the phone showed everything at once. Version 3 clears the screen and lets the building do the work. Learned: when the picture is good, take controls off it instead of arranging them better.
