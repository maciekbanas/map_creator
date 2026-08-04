library(shiny)
library(jsonlite)

tile_size <- 32L

ui <- fluidPage(
  tags$head(
    tags$link(rel = "stylesheet", href = "editor.css"),
    tags$script(src = "editor.js", defer = NA)
  ),
  div(
    class = "app-shell",
    tags$header(
      div(
        tags$span(class = "eyebrow", "SHINYPHASER TOOLKIT"),
        tags$h1("Terrain map editor"),
        tags$p("Paint a tile map, then export a Phaser-ready map.json file.")
      ),
      div(class = "status-pill", tags$span(class = "status-dot"), "Local workspace")
    ),
    div(
      class = "workspace",
      tags$aside(
        class = "sidebar",
        tags$section(
          class = "panel",
          tags$h2("Map setup"),
          div(class = "field-row",
              numericInput("map_width", "Columns", 20, min = 1, max = 100),
              numericInput("map_height", "Rows", 14, min = 1, max = 100)),
          actionButton("resize_map", "Apply size", class = "btn-secondary")
        ),
        tags$section(
          class = "panel grow",
          div(class = "panel-heading", tags$h2("Terrain tiles"),
              tags$span(class = "hint", "32 × 32 px")),
          tags$p(class = "muted", "Upload PNG tiles or make a simple solid-colour tile."),
          fileInput("tile_files", NULL, accept = "image/png", multiple = TRUE,
                    buttonLabel = "Choose PNG tiles", placeholder = "No files selected"),
          div(class = "tile-maker",
              textInput("tile_name", "Tile name", "grass"),
              div(class = "colour-row",
                  tags$label(`for` = "tile_colour", "Colour"),
                  tags$input(id = "tile_colour", type = "color", value = "#68a357")),
              actionButton("create_tile", "Create colour tile", class = "btn-secondary")),
          tags$div(id = "tile-palette", class = "tile-palette",
                   tags$p(class = "empty-state", "Add a tile to start painting."))
        ),
        tags$section(
          class = "panel export-panel",
          tags$h2("Export"),
          tags$p(class = "muted", "The JSON embeds the tiles as data URLs, so it is portable."),
          downloadButton("download_map", "Download map.json", class = "btn-primary")
        )
      ),
      tags$main(
        class = "editor-area",
        div(class = "toolbar",
            div(class = "tool-group",
                tags$button(id = "paint-tool", type = "button", class = "tool active", "✦ Paint"),
                tags$button(id = "erase-tool", type = "button", class = "tool", "◇ Erase")),
            div(class = "canvas-meta",
                tags$span(id = "map-dimensions", "20 × 14 tiles"),
                tags$span("•"), tags$span("32 px grid")),
            tags$button(id = "clear-map", type = "button", class = "text-button", "Clear map")),
        div(class = "canvas-stage",
            tags$canvas(id = "map-canvas", width = 640, height = 448,
                        `aria-label` = "Tile map painting canvas")),
        div(class = "editor-help",
            tags$span("Click and drag to paint"), tags$span("Right-click to erase"),
            tags$span(id = "cursor-position", "Tile —, —"))
      )
    )
  )
)

server <- function(input, output, session) {
  observeEvent(input$resize_map, {
    session$sendCustomMessage("resize-map", list(
      width = as.integer(input$map_width), height = as.integer(input$map_height)
    ))
  })

  observeEvent(input$create_tile, {
    session$sendCustomMessage("create-tile", list(
      name = if (nzchar(trimws(input$tile_name))) trimws(input$tile_name) else "tile",
      colour = input$tile_colour
    ))
  })

  observeEvent(input$tile_files, {
    files <- input$tile_files
    if (is.null(files)) return()
    tiles <- lapply(seq_len(nrow(files)), function(i) list(
      name = tools::file_path_sans_ext(files$name[i]),
      data = paste0("data:image/png;base64,", base64enc::base64encode(files$datapath[i]))
    ))
    session$sendCustomMessage("load-tiles", tiles)
  })

  output$download_map <- downloadHandler(
    filename = function() "map.json",
    contentType = "application/json",
    content = function(file) {
      req(input$map_json)
      parsed <- fromJSON(input$map_json, simplifyVector = FALSE)
      writeLines(toJSON(parsed, auto_unbox = TRUE, pretty = TRUE, null = "null"), file)
    }
  )
}

shinyApp(ui, server)
