# mapcreator 0.0.0.9000

## Initial development version

* Added an interactive Shiny editor with a configurable 32 × 32 pixel tile
  grid.
* Added support for uploading PNG terrain tiles and displaying them as a
  draggable palette.
* Added drag-and-drop, click-and-drag painting, erasing, and map clearing.
* Added export to a self-contained Tiled/Phaser-compatible `map.json` file.
* Embedded the editor's CSS and JavaScript in the Shiny page so the application
  works whether the project directory or `app.R` is passed to `runApp()`.
