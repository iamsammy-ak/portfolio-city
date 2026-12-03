# AK City

A portfolio for Abhishek Kumar that you drive through. The page opens above a night city, comes down to meet him beside his car, and then the car sets off: each district of the city is one part of his profile, written on the roads, facades and billboards, with a detail panel at every stop.

Districts, in order: start, education, technology, projects boulevard, achievements plaza, experience, about (the road to production) and the contact garage.

## Run it

```
npm ci
npm run dev      # local development
npm run build    # production build in dist/
npm run preview  # serve the build
npm test         # build, then run the Playwright checks against the build
```

`npm test` drives the Chrome that is already installed (no browser download). `node scripts/shots.mjs` saves review screenshots to `artifacts/shots` from a preview server on port 4517.

## Controls

- Guided tour (default): scroll, drag up or down, or hold the up and down arrows (or W and S) to drive along the route. The car pauses at each stop and its panel opens. Left and right arrows (or A and D), and the Back and Next buttons, step from stop to stop. The district menu jumps to any district.
- Skip intro is on screen for the whole opening.
- Explore freely: steer with the arrow keys or WASD, or the on-screen pad. The car stays inside the city and is stopped by buildings. The same button returns to the guided tour.
- Escape closes the district menu or collapses the panel. Inside a panel the arrow keys scroll the panel.
- Plain view: a link in the top bar opens the whole portfolio as a normal page (`?view=plain`). It is used automatically when WebGL is unavailable or when the device asks for reduced motion; `?view=3d` forces the city. `?stop=education` (or any district name) opens the city at that district.

## Where things live

- `src/content.js`: every fact on the site. Change the portfolio here and nowhere else.
- `src/ui/html.js`: turns those facts into the detail panels and the plain view.
- `src/city/`: the 3D city. `route.js` is the road the car follows, `stops.js` the stops and their cameras, `districts.js` the districts, `world.js` the sky, roads and background blocks, `kit.js` the instancing and merging, `car.js` the car and the figure, `text.js` the sign and road lettering, `app.js` the opening, controls and HUD.
- `public/`: the CV, the photo and the favicon.
- `tests/city.spec.js`: the Playwright checks.

## Credit

It follows Sri Tech's "Build a cinematic gaming portfolio" guide; all code and models were written for this project, with the models built from three.js geometry at load time.
