# shinyphaser map editor

A small [Shiny](https://shiny.posit.co/) application for painting orthogonal,
32 × 32 pixel tile maps and downloading them as `map.json`.

## Run

```r
install.packages(c("shiny", "jsonlite", "base64enc"))
shiny::runApp()
```

Run that command from the project root. The JavaScript and CSS are embedded in
the page by `app.R`, so the editor also works when launched with
`shiny::runApp("app.R")`; it does not depend on browser requests to `/editor.js`
or `/editor.css`.

Upload one or more ready-made 32 × 32 PNG files (larger files are scaled to a
tile). Drag a tile from the palette onto an empty grid cell, or select it and
click or drag over the canvas. Right-click or select **Erase** to remove cells.

## JSON format

The download follows the standard Tiled JSON structure understood by Phaser's
tilemap JSON loader: map dimensions and 32-pixel tile dimensions at the root, a
flat row-major `data` array in the `terrain` tile layer, and one tileset for
each palette item. Tile GIDs are one-based and `0` means an empty cell.

For a self-contained first version, each tileset's `image` is a PNG data URL.
If a particular `shinyphaser::add_map()` version expects file paths, save those
data URLs as PNGs and replace `image` with the corresponding served asset path;
the layer and GID representation stays the same.
