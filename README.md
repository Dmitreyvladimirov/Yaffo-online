# The Lamplighter of Jaffa

A walk through real Jaffa in the browser: Jerusalem Boulevard and the streets
around it, built from municipal open data and OpenStreetMap, with two looks for
one city. One looks like an ordinary day. In the other, every street lamp has
gone out and you are the lamplighter, with a broom.

**[Play in the browser](https://yaffo-online.dmitreyvladimirovic.workers.dev/)**

![The Lamplighter of Jaffa](docs/cover.jpg)

## What is real

- 2,619 buildings with their surveyed outlines and heights
- 7,433 trees and 2,350 street lamps at their recorded places
- 977 shop signs with names from the city's business register
- the Red Line tram on its real tracks, with its real stops; you can ride it
- street names in Hebrew, English and Arabic

About thirty houses and landmarks were modelled one by one after photographs.
The rest have windows, balconies and colours typical of the area, not their
own. The ground is flat, although Old Jaffa stands on a hill. The credits
inside the game list what is measured, what is modelled and what is invented.

## Run it

No build step and no dependencies to install:

```sh
python3 -m http.server 8000 -d public
```

Open http://localhost:8000. Add `#real` to the address for the ordinary look.
A computer with a graphics card gives the best picture; phones get a lighter version.

## How it works

| Part | Files |
|---|---|
| Start, camera, movement, main loop | `public/js/main.js` |
| Ground, houses, roofs, collisions | `city.js`, `dress.js`, `shape.js` |
| Houses modelled from photographs | `houses.js`, `corner.js`, `blvd.js`, `sights.js`, `landmarks.js` |
| Light, sky, picture after rendering | `env.js`, `post.js`, `lamps.js` |
| People and their movement | `people.js`, `folk.js`, `cast.js`, `walker/` |
| Radio and city sounds | `public/radio/` |
| Tram, cars, cycle path | `tram.js`, `saloon.js`, `traffic.js`, `strip.js` |
| Tasks and magic | `quest.js`, `magic.js`, `play.js`, `roofs.js` |
| The two looks | `skin.js` holds the contract, `worlds/` the looks |

- **Everything is static.** The city is two JSON files, 1,007 KB before
  compression, and the browser builds the geometry when the page opens.
- **One city, two looks.** Shared code never imports a file of either look; all
  differences go through one object described in `skin.js`.
- **Drawn facades.** Ordinary houses get their windows from a shader. A matching
  JavaScript hash puts real sills, shutters and balconies on the same openings.
- **No aerial photo.** The view from above is drawn by `tools/roofs.py` from the
  building outlines.

`tools/` holds the scripts that prepared the data, and `tools/audit.py` checks
every change for private data and files without a known licence.

## Who did what

This is a personal project and an experiment in directing AI models.

- **[@Dmitreyvladimirov](https://github.com/Dmitreyvladimirov)** came up with the
  idea, chose Jaffa and the route, set the look, picked references, played the
  builds, rejected what did not work and decided what to keep.
- **Claude, an AI model by Anthropic,** wrote the code, prepared the data,
  modelled the houses and wrote the opening waltz, following that direction.

## Known limits

- Frame rate has not been measured on a range of real devices.
- Progress is not saved when the page is reloaded.
- Some shops in the register have closed or changed since it was updated.

## Licence

Code: [MIT](LICENSE). Map data: ODbL. Characters, textures and sources:
[THIRD_PARTY.md](THIRD_PARTY.md).
