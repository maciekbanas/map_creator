function initialiseMapEditor() {
  "use strict";

  const TILE = 32;
  const canvas = document.getElementById("map-canvas");
  const ctx = canvas.getContext("2d");
  const palette = document.getElementById("tile-palette");
  let width = 20;
  let height = 14;
  let cells = Array(width * height).fill(-1);
  let tiles = [];
  let selected = -1;
  let tool = "paint";
  let pointerDown = false;
  let draggedTile = -1;

  function escapeText(value) {
    const node = document.createElement("span");
    node.textContent = value;
    return node.innerHTML;
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#111a25";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    cells.forEach((tileIndex, index) => {
      if (tileIndex < 0 || !tiles[tileIndex]) return;
      const x = (index % width) * TILE;
      const y = Math.floor(index / width) * TILE;
      ctx.drawImage(tiles[tileIndex].image, x, y, TILE, TILE);
    });
    ctx.strokeStyle = "rgba(167, 190, 211, .16)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x++) {
      ctx.beginPath(); ctx.moveTo(x * TILE + .5, 0); ctx.lineTo(x * TILE + .5, height * TILE); ctx.stroke();
    }
    for (let y = 0; y <= height; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * TILE + .5); ctx.lineTo(width * TILE, y * TILE + .5); ctx.stroke();
    }
    syncJson();
  }

  function syncJson() {
    const map = {
      width, height,
      tilewidth: TILE, tileheight: TILE,
      orientation: "orthogonal",
      renderorder: "right-down",
      infinite: false,
      layers: [{
        id: 1, name: "terrain", type: "tilelayer", x: 0, y: 0,
        width, height, opacity: 1, visible: true,
        data: cells.map(value => value < 0 ? 0 : value + 1)
      }],
      tilesets: tiles.map((tile, index) => ({
        firstgid: index + 1,
        name: tile.name,
        tilewidth: TILE, tileheight: TILE,
        tilecount: 1, columns: 1,
        image: tile.source,
        imagewidth: TILE, imageheight: TILE
      })),
      version: 1.10,
      tiledversion: "1.10.2",
      type: "map"
    };
    if (window.Shiny) Shiny.setInputValue("map_json", JSON.stringify(map), {priority: "event"});
  }

  function redrawPalette() {
    if (!tiles.length) {
      palette.innerHTML = '<p class="empty-state">Upload PNG tiles to begin.</p>';
      return;
    }
    palette.innerHTML = tiles.map((tile, i) => `
      <button class="tile-card ${i === selected ? "selected" : ""}" data-index="${i}" title="Drag ${escapeText(tile.name)} onto the map" draggable="true">
        <img src="${tile.source}" alt=""><span>${escapeText(tile.name)}</span>
      </button>`).join("");
  }

  function addTile(name, source) {
    if (tiles.some(tile => tile.source === source)) return;
    const image = new Image();
    image.onload = () => { render(); };
    image.src = source;
    tiles.push({name, source, image});
    if (selected < 0) selected = 0;
    redrawPalette();
  }

  function resizeMap(nextWidth, nextHeight) {
    nextWidth = Math.max(1, Math.min(100, Number(nextWidth) || width));
    nextHeight = Math.max(1, Math.min(100, Number(nextHeight) || height));
    const next = Array(nextWidth * nextHeight).fill(-1);
    for (let y = 0; y < Math.min(height, nextHeight); y++)
      for (let x = 0; x < Math.min(width, nextWidth); x++) next[y * nextWidth + x] = cells[y * width + x];
    width = nextWidth; height = nextHeight; cells = next;
    canvas.width = width * TILE; canvas.height = height * TILE;
    document.getElementById("map-dimensions").textContent = `${width} × ${height} tiles`;
    render();
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.floor((event.clientX - rect.left) * canvas.width / rect.width / TILE),
      y: Math.floor((event.clientY - rect.top) * canvas.height / rect.height / TILE)
    };
  }

  function paint(event) {
    const p = point(event);
    document.getElementById("cursor-position").textContent = `Tile ${p.x + 1}, ${p.y + 1}`;
    if (!pointerDown && event.type === "pointermove") return;
    if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height) return;
    const erase = tool === "erase" || event.buttons === 2 || event.button === 2;
    if (!erase && selected < 0) return;
    const value = erase ? -1 : selected;
    const index = p.y * width + p.x;
    if (cells[index] !== value) { cells[index] = value; render(); }
  }

  palette.addEventListener("click", event => {
    const card = event.target.closest(".tile-card");
    if (!card) return;
    selected = Number(card.dataset.index); tool = "paint"; redrawPalette(); updateTools();
  });
  palette.addEventListener("dragstart", event => {
    const card = event.target.closest(".tile-card");
    if (!card) return;
    draggedTile = Number(card.dataset.index);
    selected = draggedTile;
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", String(draggedTile));
    redrawPalette();
  });
  palette.addEventListener("dragend", () => { draggedTile = -1; canvas.classList.remove("drop-target"); });
  canvas.addEventListener("dragover", event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    canvas.classList.add("drop-target");
  });
  canvas.addEventListener("dragleave", () => canvas.classList.remove("drop-target"));
  canvas.addEventListener("drop", event => {
    event.preventDefault();
    canvas.classList.remove("drop-target");
    const tileIndex = Number(event.dataTransfer.getData("text/plain"));
    const p = point(event);
    if (Number.isInteger(tileIndex) && tiles[tileIndex] && p.x >= 0 && p.y >= 0 && p.x < width && p.y < height) {
      cells[p.y * width + p.x] = tileIndex;
      selected = tileIndex;
      render();
    }
  });
  canvas.addEventListener("pointerdown", event => { pointerDown = true; canvas.setPointerCapture(event.pointerId); paint(event); });
  canvas.addEventListener("pointermove", paint);
  canvas.addEventListener("pointerup", () => { pointerDown = false; });
  canvas.addEventListener("contextmenu", event => event.preventDefault());

  function updateTools() {
    document.getElementById("paint-tool").classList.toggle("active", tool === "paint");
    document.getElementById("erase-tool").classList.toggle("active", tool === "erase");
  }
  document.getElementById("paint-tool").onclick = () => { tool = "paint"; updateTools(); };
  document.getElementById("erase-tool").onclick = () => { tool = "erase"; updateTools(); };
  document.getElementById("clear-map").onclick = () => { cells.fill(-1); render(); };

  if (window.Shiny) {
    Shiny.addCustomMessageHandler("resize-map", data => resizeMap(data.width, data.height));
    Shiny.addCustomMessageHandler("load-tiles", incoming => incoming.forEach(tile => addTile(tile.name, tile.data)));
  }
  render();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialiseMapEditor, {once: true});
} else {
  initialiseMapEditor();
}
