# My village: Neeladriraopeta at Sankranti

An interactive 3D model of Neeladriraopeta, Andhra Pradesh, laid out from its map, with the Sankranti celebrations in the field beside the Pushkar Lift Canal Bridge. Made for phones first, and works up to large screens. Built with React, Vite, Three.js, `@react-three/fiber` and `@react-three/drei`.

## Run and deploy

```bash
npm install      # Node 20.19 or newer
npm run dev      # http://localhost:5173
npm run build    # writes dist/
```

Vercel: push the folder to a Git repository and import it, or run `npx vercel`. `vercel.json` already sets the Vite preset and caching. Commit the `package-lock.json` that `npm install` creates.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/config/site.json` | Origin (17.1729415, 82.038108), default map position and size, festival centre |
| `src/config/landmarks.json` | Pins: name, Telugu name, note, position, building model |
| `src/config/lighting.js`, `views.js` | Early morning, golden hour and evening; camera views |
| `src/data/village.json` | Houses, trees, roads, water and fields, generated from the map |
| `src/scene/` | Village scene. `festival/` holds the arena, bonfire, muggulu, harvest props, kites and crowd |
| `src/ui/` | `Splash.jsx` (opening screen), `Hud.jsx` (play, stops, mode, zoom, sound), `Tools.jsx` (buttons at the top right), cards, and the Map and places panel |
| `src/lib/` | Coordinates, state, tour timing, sounds, geometry helpers |
| `tools/trace_blueprint.py` | Rebuilds `village.json` from the map image |

One scene unit is one metre. x points east, z points south.

## Buttons at the top right

From the top:

1. **Map and places** opens the list of places and their notes.
2. **Time of day** goes round early morning (the default), golden hour and evening.
3. **Grid** lays a survey grid over the ground, with a line every 25 m. It is off when the page opens.
4. **Compass** looks straight down on the whole village. Tap again to go back to the view before. The red end of its needle points north.

On phones the last three are icons, and a short message says what each tap did. The grid's position and size are in `src/config/site.json`.

The scale assumes the `875m` in the Google Maps link is the height of the picture on the ground. The traced highway comes out about 23 m wide, which fits, but check one known distance on site before relying on measurements.

**Map picture.** The Google Maps aerial that the village was traced from is `tools/reference/neeladriraopeta.jpg` (© Airbus, CNES, Maxar). The site does not use it or serve it. It is only for rebuilding the village, so leave it out of a public repository unless Google's terms allow it.

## Opening screen

`src/ui/Splash.jsx` and `splash.css`. It stays for 3.5 seconds (`STAYS`), then fades into the overview; a tap goes in sooner. Everything on it is drawn in code. The Telugu title is set in Ramabhadra from Google Fonts, with Mandali and Noto Sans Telugu behind it. Ramabhadra has one weight and no Latin letters, so keep `font-weight: 400` on it and a second font for the English line.

## Moving around

**Play tour** runs the whole tour like a film, in about 70 seconds, standing still for three seconds at each stop. A tap, drag or scroll pauses it. **Stops** lists every place for a one-tap jump, with the ways by the Sivalayam.

**Scroll tour (the default).** Scrolling moves the camera from the overview through Highway Entry, Bhageeratha Bomma, Sri Kodhanda Ramalayam & Sri Venkateswara Swami Temple, Sri Krishnalayam, KV Malleswara Rao house, the Pushkar Lift Canal Bridge and the celebrations. Scrolling back up runs it in reverse.

**Free explore.** The camera is free, and tapping a pin takes you there.

| | Tour | Explore |
| --- | --- | --- |
| Scroll | Travel | Zoom towards the pointer |
| Drag (mouse) | Look around | Look around; right-drag moves the map |
| One finger | Up and down travels, sideways looks around | Moves the map |
| Two fingers | Zoom and move | Zoom and turn |
| Double-click or double-tap | Go closer to that spot | Go closer to that spot |
| Keyboard | Page Up, Page Down | |

Stops and camera points are in `src/config/tour.js`; scroll distances are at the top of `src/lib/tour.js` and the Play speed is in `src/scene/CameraRig.jsx`.

**Routes by the Sivalayam.** From the family house along the canal, or straight up the edge of the village from the highway. Both stop at the temple and carry on beside the canal, over the bridge, to the celebrations. **To the celebrations** starts at the temple. The way to the temple is found over the real lanes by `src/lib/lanes.js`; the way on is `path` in `src/config/tour.js`. No line is drawn on the road.

## Sound

All made in the browser by `src/lib/sound.js`, so there are no audio files to license. `src/scene/Ambience.jsx` decides what plays, and nothing plays while the camera is travelling:

- Bonfire: only while the camera stands with a junction fire in the picture.
- Crackers and bonfire: only at the celebrations.
- Birds: only in the early morning, for about nine seconds on arriving somewhere.

A sound that is not wanted fades out in half a second and is stopped. Browsers allow sound only after a tap or a key press, so the first one switches it on. The speaker button mutes it and remembers the choice.

## The camera

`src/scene/CameraRig.jsx` has one owner at a time. While the rig flies, tours or rests, OrbitControls is off. It is switched on when a visitor drags, pinches or zooms, and the rig takes over again on the next scroll, stop or Play. Keep it that way when adding movements: two things moving the camera at once is what makes it shake.

## People, fires and kites

`src/lib/crowd.js` gives about 230 people somewhere to go: neighbours' houses, the temples, the family house and the celebrations. They follow the lanes, go in at the door, stay a while and come home. The rest watch or stroll at the celebrations and fires. Visitors who ask their device for less motion see them standing still. Junction fires are in `src/config/bonfires.json`.

## The family house

KV Malleswara Rao house is the first entry in `landmarks.json`. Its position comes from the mark on the reference map. Its `note` is the Telugu tribute, and `profile` holds his details and the comment below it (`comment`), so change the words there. His photo is `public/family/malleswararao.jpg`; `index.html` loads it first, during the opening screen. `public/family/sriram.jpg` is for the card at the bottom left. Houses within 30 m are kept single-storey so it stands out. The open ground beside it is `PLOTS` in `tools/trace_blueprint.py`.

His ID card (`src/ui/IdCard.jsx`) is up only while the camera stands at the house, or the house is chosen from its pin, and goes as soon as the tour moves on. The maker's card at the bottom left reads `src/config/profile.json`.

**Before making the site public:** this card links real names and faces to the exact location of a family home. Remove the `my-house` entry and `public/family` from any version that strangers can open, unless the family is happy with that.

The Pushkar Lift Canal Bridge is the western crossing, at the end of West Street, as marked by hand. The one the map labels New Colony Bridge is separate, further east. The celebrations are in the open field just across the western bridge.

## Landmarks

`positionSource` says how far to trust a position:

- `map`: read from a label on the reference map
- `approximate`: a guess. Sachivalayam, Community Hall, Vinayaka Temple and Vidya Nidhi UP School are not labelled on the map
- `marked`: marked by hand on a map
- `resident`: placed as described by someone from the village (Bhageeratha Bomma at the highway edge, the big Sivalayam at the corner). The map itself labels Shivalayam about 80 m west of this spot
- `layout`: part of the imagined festival layout

To try another spot for one, select it, choose **Move pin** and click the ground. That shows only in your own browser. To change it for everyone, copy the coordinates shown in its panel into `src/config/landmarks.json`. Names and notes are changed there too.

## What is real and what is imagined

Roads, canals, the tank, fields and the highway are traced from the aerial. House positions, footprints and roof tones are detected from it, so a few will be sheds or merged roofs. Heights, wall colours, doors and building styles are invented. The celebration ground is an imagined layout on open land beside the bridge.

The arena is shown as festival architecture, with roosters on display and no fight. Its note states that cockfighting is banned.

## Rebuilding the village from a new map

```bash
pip install opencv-python-headless numpy
python tools/trace_blueprint.py tools/reference/neeladriraopeta.jpg --debug trace.png
```

Roads, water and field outlines are hand-drawn pixel coordinates at the top of the script. Houses and trees are found automatically. Open `trace.png` to check the result.
