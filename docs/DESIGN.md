# Design

The live site is the reference. Every picture and film comes from one 3D model, so materials and light stay the same throughout.

## Idea
You press once and arrive in one shot. After that the building answers to your hand: turn it, point at a floor, lift it open, walk inside. The camera never cuts, and nothing moves unless you moved it.

## Colour: Blue Hour Mineral
| Name | Hex | Job |
|---|---|---|
| Pale | `#f1f5f7` | Every surface that carries words |
| Ink | `#20333e` | Text, the name |
| Steel | `#456778` | Quiet details, shaded windows |
| Clear blue | `#0876b9` | **Only** what is chosen, and the one main button |
| Soft | `#aabcc6` | Lines |
| Sun | `#f6c777` | **Only** direct sun and lit windows |

No purple and no pink, in the pictures either. Evening is soft gold, night is navy.

## Type: IBM Plex Sans
Free under the SIL Open Font License. Weights 400, 500 and 600. Numbers that change line up (tabular figures). Sentence case.

## Layout
- The picture fills the screen, with one small control on it. If something can wait, it stays hidden until it is reached for.
- The picture dims only while a floor or a light is being pointed out, so that part keeps its real light.
- The opening is the name from edge to edge, standing in the clouds, and one button.
- Controls are round pills on Pale. Sheets have 24px corners. No shadows, no see-through glass.
- One blue button at a time. Before walking in it is "Walk inside", after that it is "Book a visit".
- Phone: controls sit at the bottom, where the thumb is. Details come up from the bottom.

## Hands
| | Laptop | Phone |
|---|---|---|
| Choose a floor | Point | Hold, slide |
| Open it | Click | Let go |
| Turn the building | Drag | Swipe sideways |
| Change your mind | Move away | Slide off the edge |
| Move down the page | Scroll | Swipe up |

## Motion
| Moment | What moves | Time |
|---|---|---|
| Opening | The name lifts past you, then one film: down through the clouds to the tower | 8.5 s, only after Explore, can be skipped |
| Turning | The building follows the hand, slows, and settles on a sharp picture | as long as you like |
| Choosing a floor | The lit strip glides, the big number rolls | 0.3 s |
| Choosing a light | The building turns to that side, the light changes, homes light up from the bottom | 3 s |
| 48 homes | The day runs with the scroll | yours |
| Plots | The camera rises, then the plots draw themselves | 4 s, once |
| Opening a floor | Everything above lifts away while the camera flies in and tilts over | 2.5 s |
| Walking in | Down into the room, and the ceiling closes behind you | 3.5 s |
| Room to room | You move past the furniture, built from real distances | 1.3 s |
| Going back | The same films, in reverse | same |

No section fades up on arrival. With reduced motion on, films are skipped and everything still works.

## Words
Plain and specific: "Sun on the west balcony, 12:35 pm to 5:05 pm." Banned: luxury, elevate, redefine, curated, nestled, dream home.
