# Tetris plan

- [x] 1. Scaffold Vite + Vue project; production build passes. (dist built, ~71 KB JS)
- [x] 2. Implement core game logic (board, pieces, rotation, collision, line clear, scoring, hold) as a pure module. (src/game.js, smoke-verified)
- [x] 3. Add node:test unit tests for logic; run full suite green. (14/14 pass)
- [x] 4. Build Vue options-API UI: board, next/hold, stats, overlays, styles. (App.vue + style.css, build/test green)
- [x] 5. Wire keyboard controls and game loop; verify in browser, run all tests and build. (preview checked: 200 cells, start/hard drop/pause/hold work; build + 14 tests green)
- [x] 6. Scale board 1.5x and set page background to dark blue. (board 379.5x754.5, bg #0a1a3f; build + browser verified)
- [x] 7. Containerize with Docker and document in README.md. (Dockerfile + nginx.conf + README added; no Docker daemon/userns in sandbox so image not built/run here — npm ci/build and static serving verified)
