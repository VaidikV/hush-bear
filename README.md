<h1 align="center">Hush, Bear</h1>

<p align="center">
  A cozy browser game about a small mouse, a sleeping bear and a quilt full of holes.
</p>

<p align="center">
  <a href="https://vaidikv.github.io/hush-bear/"><b>Play it in your browser</b></a>
</p>

<p align="center">
  <a href="https://vaidikv.github.io/hush-bear/"><img src="docs/media/title.jpg" alt="A bear asleep in bed, with Hush, Bear embroidered on the turned-down sheet" width="100%"></a>
</p>

Bear sleeps all winter long. But the quilt has worn thin, and the cold is getting in.

You have a needle, a basket of scraps, and until spring. Pick a piece of cloth, sew it over a worn patch, and it remembers what it used to be. The lining of a coat that once fell in a pond turns back into water, ducks included.

There are twelve patches to mend. There are no timers and no scores, and you can't lose.

<p align="center">
  <img src="docs/media/gameplay.gif" alt="Choosing a scrap of blue satin, sewing it down along a chalk line, and watching it become a duck pond" width="640">
</p>

## Every stitch is a note

Each stitch plays the next note of Brahms' Lullaby, so the pace of your sewing sets the pace of the tune. Your stitches stay exactly as wonky as you drew them, and the quilt is saved for next time.

| | |
| --- | --- |
| ![A sleeping moon and stars on threads above a navy patch](docs/media/moon.jpg) | ![A frog taking a bubble bath in a teacup](docs/media/frog.jpg) |
| ![An owl on a stump in a forest of felt trees](docs/media/forest.jpg) | ![The mouse watching ducks on a satin pond](docs/media/pond.jpg) |
| ![A log cabin with a lit window on a tartan hillside](docs/media/cabin.jpg) | ![Sheep wandering into a patch of felt flowers](docs/media/flowers.jpg) |

<p align="center">
  <img src="docs/media/all-twelve.jpg" alt="The whole quilt mended, with twelve fairy lights glowing above the sleeping bear" width="100%">
</p>

## How to play

[Open it in your browser](https://vaidikv.github.io/hush-bear/), or download [`Hush, Bear.html`](Hush%2C%20Bear.html) and double-click it. The whole game is that one file, and it works offline. It is best on a laptop or desktop, with the sound on.

| Do this | To |
| --- | --- |
| Click a patch with a golden thread | mend it |
| Hold and draw along the chalk line | sew |
| Click further along the line, or hold <kbd>Space</kbd> | let the mouse sew for you |
| Click an animal, the bear, the mouse or the lamp | say hello |
| Click anywhere else on the quilt | walk there |
| Drag, scroll | look around, come closer |
| <kbd>M</kbd> | turn the sound on or off |

## How it's made

The game contains no image, 3D model or sound files. Everything is made by code when the page opens.

- **Cloth.** Twelve fabrics, from corduroy to towelling, are drawn by one shader: weave, stitches, puckers along the seams and all. The satin pond is the same shader slowly turning into water.
- **Fur.** The bear is drawn in up to 24 thin layers, each keeping only the tips of the hairs. Animals further away get fewer layers.
- **Creatures.** Each one is described as a handful of soft shapes that melt together, then turned into a mesh.
- **A quilt that breathes.** The bear's breathing moves the whole quilt, and everything standing on it rides along.
- **Sound.** The music box, the wind, the snoring and the sheep are all synthesised with the Web Audio API.

Built with [three.js](https://threejs.org), WebGL 2 and plain JavaScript.

## Working on it

```sh
npm install
npm run build
```

This rebuilds `Hush, Bear.html` and `docs/index.html`, the copy that the website serves.

| File | What's in it |
| --- | --- |
| `src/main.js` | the story, camera and controls |
| `src/world.js` | the shape of the bed, and which patch is which |
| `src/quilt.js` | fabrics, sheet and thread |
| `src/life.js` | what each scrap turns into |
| `src/sew.js` | the stitching |
| `src/bear.js`, `src/mouse.js`, `src/room.js` | the cast and the bedroom |
| `src/materials.js`, `src/blob.js`, `src/post.js` | felt, fur, modelling, and the finishing touches to the picture |
| `src/audio.js` | every sound |

## Credits

The tune is Brahms' Lullaby (1868), in the public domain. The game includes [three.js](https://github.com/mrdoob/three.js) (MIT) and the typeface [Averia Serif Libre](http://iotic.com/averia/) (SIL Open Font License). Full notices are in [CREDITS.md](CREDITS.md).
