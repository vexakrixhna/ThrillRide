# ThrillRide

An interactive 3D roller coaster simulation built with Three.js and WebGL.

A five-car train travels along a closed 435-metre track with two vertical loops. It speeds up on descents and slows down on climbs. You can watch from above, follow the train, or ride in the front row.

## Run it

Open `index.html` in Chrome, Edge or Firefox with WebGL 2 enabled. Keep `index.html`, `style.css` and `ride.js` together. Three.js is bundled into `ride.js`, so it works offline.

To use a local server instead, run `python -m http.server 8000` in this folder and open http://localhost:8000.

## Controls

- **Start, Pause, Reset**: control the train. Reset keeps the selected view and speed.
- **Ride speed**: 0.25× to 2.00×.
- **Overview, Follow, First-person**: choose the camera. In Overview, drag to orbit and scroll to zoom.
- **Day / Night**: change the sky, fog and lighting.

## Files

- `index.html`, `style.css`: page and interface
- `src/track.js`: track curve, loops and local axes
- `src/ride.js`: park, train, cameras and animation
- `ride.js`: the built bundle that the page loads
- `check-track.mjs`: checks track length and smoothness
- `ThrillRide_Report.docx`: project report

## Change the code

Edit the files in `src`, then rebuild:

```
npm install
npm run build
npm run check
```

Three.js r170 is used under the MIT licence.
