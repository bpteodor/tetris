# Tetris

A Tetris game that runs in the browser, built with Vue 3 (options API) and Vite.

## Requirements

- Docker (for the containerized version)
- Or Node.js 22+ and npm (for local development)

## Run with Docker

1. Build the image:

   ```sh
   docker build -t tetris .
   ```

2. Run the container:

   ```sh
   docker run -d --name tetris -p 8080:80 tetris
   ```

3. Open http://localhost:8080

To stop and remove the container:

```sh
docker stop tetris
docker rm tetris
```

To rebuild the image after changes:

```sh
docker build -t tetris .
```

For a quick trial run without keeping a container around:

```sh
docker run --rm -p 8080:80 tetris
```

Change the host port by editing the mapping, e.g. `-p 3000:80` to listen on port 3000.

## Development without Docker

```sh
npm install
npm run dev
```

Open the URL printed by Vite (default http://localhost:5173).

Other commands:

- `npm run build` — production build in `dist/`
- `npm run preview` — serve the production build locally
- `npm test` — run the unit tests (node:test)

## Controls

- Arrow keys: move / soft drop
- Up or X: rotate clockwise; Z: rotate counter-clockwise
- Space: hard drop
- C or Shift: hold piece
- P: pause
- Enter: start / restart

## How the Docker image works

The Dockerfile is multi-stage:

1. `node:22-alpine` installs dependencies and builds the static site with Vite.
2. `nginx:alpine` serves the contents of `dist/` on port 80.

The nginx config provides SPA fallback (`try_files $uri $uri/ /index.html`) and long-lived caching for Vite's content-hashed `/assets/` files.
