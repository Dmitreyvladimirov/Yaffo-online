# Tools

The scripts that turned open data into the files under `public/`. They are kept
as they were used, so read them as a record of the method. They are not a
one-command build: raw downloads are not stored here, folder names are
hard-coded, and the city changes its records from time to time.

| Script | Job |
|---|---|
| `data/munij.py`, `data/morej.py` | download municipal layers |
| `data/ovj.py` | download streets, tracks and land use from Overture Maps |
| `data/prepj.py`, `data/prepk.py`, `data/post.py`, `data/strip.py`, `data/remap.py` | turn them into `buildings.json` and `world.json` (decimetres, x east, z south) |
| `roofs.py` | draw the city from above; replaces the municipal aerial photo |
| `people/` | convert Rocketbox characters to compact JSON |
| `blender/` | model the facade bays in Blender and bake them |
| `leaves.py`, `treebake.py` | tree leaves and distant trees |
| `music/theme.py` | compute the waltz, note by note |
| `audit.py` | check that nothing unlicensed or private is in the repository |
| `screenshot.mjs` | run the game in a headless browser and take pictures |

`prepk.py` and `strip.py` also read an aerial image (`ortho/j20.jpg`) for tree
tints and the position of the beds. It is not included, because its terms of
reuse are not confirmed.
