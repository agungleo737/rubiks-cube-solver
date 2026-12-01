# rubiks-cube-solver

Deterministic 3x3x3 Rubik's Cube solver in Node.js using Kociemba's two-phase algorithm. Built for the make.fun `rubiks-cube-solver-01-run-20261129` bounty with no external dependencies.

## How it works

- Builds move and pruning tables in memory at startup.
- Finds a valid fallback solution first, then searches across 3 phase-two axes on both the cube and its inverse (6 views total).
- Stops using fixed integer node budgets instead of wall-clock timers so results are repeatable.
- Maps each candidate back, replays it on the original cube to verify, and keeps the shortest normalized move sequence.
- Rejects unsolvable cubie permutations, orientations, or parity errors.

## Requirements

- Node.js 22.18 or later

## Usage

Provide an input directory containing `i001/cube.txt` through `i010/cube.txt` (each a 54-char URFDLB facelet string):

```bash
MAKEFUN_INPUT_DIR=./input MAKEFUN_OUTPUT_DIR=./output node main.ts
```

Solutions are written to `<output>/<id>/solution.txt` as space-separated half-turn moves (`U`, `U2`, `U'`, `R`, etc.).

## Tests

```bash
npm test
```

## Files

- `main.ts` - batch runner reading `cube.txt` and writing `solution.txt`
- `solver.mjs` - six-view orchestration and candidate selection
- `search.mjs` - Kociemba two-phase search and pruning tables
- `frames.mjs` - cube rotations, inversion, move normalization, and solvability checks
- `cube.mjs` - cubie model and facelet conversion
- `tests/` - unit, integration, and benchmark scripts

## License

MIT. See [LICENSE](LICENSE), [NOTICE](NOTICE), and [LICENSE.makefun](LICENSE.makefun) for upstream cubejs and make.fun notices.
