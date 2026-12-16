# One Revolution

[Download the film](https://github.com/crossps/one-revolution-3js/releases/download/v1.0.0/one-revolution.mp4) ? 60 seconds ? 1920 ? 1080 ? 60 fps

A sundial drifts through space. The camera drops into a forest on its rim and flies through eight ages in one continuous shot. A mammoth hunt gives way to the first fire, then fields, factories and a neon city. The last inhabitants turn to watch the camera pass before they leave. Trees take root in the ruins, and the flight returns to its first frame.

The browser draws the entire world with three.js and GLSL. The geometry, textures and animation come from code, so you can jump straight to any of the 3,600 frames.

## Watch in a browser

Run this from the repository root with Python 3.

```sh
python tools/serve.py
```

Open the printed address in a WebGL2 browser and append `?play=1` to start the flight. Use `?play=1&from=40` to begin at the last city or `?t=18.5` to hold on the first fire. Add `&w=960` for a lighter preview.

## Render an MP4

The renderer uses Microsoft Edge, a WebGL2-capable GPU and Python 3. Install FFmpeg with both `ffmpeg` and `ffprobe` on your PATH.

```sh
python -m pip install -r requirements.txt
python tools/render.py work/final --w 1920 --spp 6 --chunk 60
```

The finished film is `work/final/video.mp4`. The renderer saves one second per chunk and reuses complete chunks on the next run. Use a fresh output folder after changing the scene or render settings.

To make a contact sheet of individual moments, run

```sh
python tools/stills.py 0,9.4,18.5,28,37.5,43,51.5,55,59 --w 960 --spp 2
```

The sheet and individual frames land in `work/look/`.

## Find a scene

| Files in `web/` | What to edit |
| --- | --- |
| `timeline.js` | Camera path and event timing |
| `ages.js`, `world.js`, `sets.js`, `city.js` | The disk, settlements and skyline |
| `scenes.js`, `actors.js`, `body.js` | Choreography, figures and animal movement |
| `flora.js`, `leaves.js` | Forest and regrowth |
| `sky.js`, `air.js`, `fx.js` | Space, atmosphere, fire and sparks |
| `main.js`, `post.js` | Frame sampling, motion blur and final color |

## License

[MIT](LICENSE). The bundled [three.js r180](web/vendor/LICENSE) retains its original MIT license.
