# TypeScript Squat MVP

TypeScript version of the JavaScript MediaPipe analyzer, with the same UI theme and flow, now supporting multiple exercises.

## Folder structure

```text
ts-fitness-trainer/
  package.json
  tsconfig.json
  index.html
  README.md
  src/
    main.ts
    styles.css
    config/
      thresholds.ts
    core/
      squatAnalyzer.ts
    utils/
      geometry.ts
    types/
      common.ts
      mediapipe.d.ts
```

## Run

From `ts-fitness-trainer/`:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (usually `http://localhost:5173`).

## Notes

- MediaPipe is loaded via CDN in `index.html`.
- Threshold tuning is in `src/config/thresholds.ts`.
- Core analyzers:
  - `src/core/squatAnalyzer.ts`
  - `src/core/hamstringCurlAnalyzer.ts`
  - `src/core/heelRaiseAnalyzer.ts`
- Exercise selector switches analyzers in real time.
- `src/ui/demoAnimator.ts` renders a looping "good rep" animation for each exercise.
