# Workout companion

A personal workout app for phone and laptop: **https://collinsomoigui.github.io/workout-companion/**

It shows today's workout, walks through it set by set, times the rests and keeps a history. There is no account and no server. Workout records stay in the browser on each device, and never reach this repository.

## Change something

Most changes need no code. Targets, exercises, the routine, bands, theme and rest time can all be changed inside the app.

To change the app itself, edit a file and save it to the `main` branch. GitHub then tests the app and publishes it in a few minutes. If a test fails, the live app stays as it was. Progress shows under the **Actions** tab.

| To change | Edit |
| --- | --- |
| Colours, fonts and other design tokens | `src/index.css` |
| Starting exercises and instructions | `src/data/exercises.ts` |
| Starting routines | `src/data/routines.ts` |
| Buttons, cards and other components | `src/ui/kit.tsx` |
| Screens | `src/screens/` |

## Run it on a computer

You need [Node.js](https://nodejs.org) 22 or newer. In a terminal, inside this folder:

```sh
npm install     # once, to download the parts it is built from
npm run dev     # opens a local copy; the address is printed
npm test        # checks the rules and the storage
npm run e2e     # clicks through the real app at phone and laptop size
```

## How it is built

React, TypeScript, Vite and Tailwind CSS, with records in IndexedDB through Dexie, and Zod to check backup files. The code has three layers: screens (`src/screens`, `src/ui`), workout rules (`src/logic`) and storage (`src/data`). Screens change data only through `src/data/actions.ts` and small Dexie calls for undo.

Finished workouts keep a copy of the exercise and target of that day, so editing the routine never rewrites history.

## Exercise pictures

The pictures in `public/exercises` are renders of a posed 3D figure made for this app. The body is based on MakeHuman data (CC0). Exercises you add yourself show a "no picture yet" box.

The body pictures in `public/body` come from the same CC0 body: one plain picture per side, plus one see-through glow for each muscle. The app stacks them, so they follow whatever routine is set.
