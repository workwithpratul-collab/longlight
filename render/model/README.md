# The model and its tools

One Blender model makes every picture and film on the site.

| File | What it does |
|---|---|
| `town.py` | The whole place: township, tower, furnished homes, light for every hour. Runs in Blender. |
| `furn.py`, `kit.py` | Make `furn.blend` (cloth simulated once) and `kit.blend`, `car.blend` (free models, see the main README for credits) |
| `plan.py` | Every camera, and the lists of pictures to make |
| `post.py` | Sky, haze and colour for a finished render |
| `film.py`, `warp.c` | Rebuild the frames between renders from real distances |
| `drop.py`, `cloud3.c` | The opening, with its own cloud renderer |
| `name_layer.py` | The near clouds the name stands behind |
| `media.py` | Turns renders into the site's files |

## Make one picture
Write a list, `test-list.json`:

`[{"out":"test/tower","m":440,"cam":[-37,-94,25],"at":[8,10,18.5],"lens":31,"w":960,"h":540,"spp":16}]`

`m` is minutes after midnight and must be one of the hours in `HR` in `town.py`. Then:

`blender -b --factory-startup --python town.py -- jobs=test-list.json gpu=1`

Add `"fl":7,"lift":62` to lift floor 7 open.

## Good to know
- `media.py` and `drop.py` were run on Linux, with paths set at the top of each file. Change those paths before running them again.
- The cloud colours were measured from a picture Pratul made, which isn't in this repository.
- Finished renders are large and aren't kept in Git.
