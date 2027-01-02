const { app, BrowserWindow, Menu, Tray, ipcMain, screen, nativeImage } = require("electron");
const path = require("node:path");
const { Pet, WIDTH, HEIGHT } = require("./behavior.cjs");

let window, tray, pet, timer;
let paused = false;
let muted = false;
let clickTimer;
let ignore = false;

function switchMode(mode) {
  clearTimeout(clickTimer);
  paused = false;
  if (mode === "toggle") pet.click();
  else pet.change(mode);
  updateMenu();
}

function updateMenu() {
  const menu = Menu.buildFromTemplate([
    { label: "Reena · Wolfeus LakeHouse", enabled: false },
    { type: "separator" },
    { label: pet.mode === "follow" ? "Stop following" : "Follow cursor", click: () => switchMode("toggle") },
    { label: "Feed Reena", click: () => switchMode("food") },
    { label: "Let Reena sleep", click: () => switchMode("sleep") },
    { label: paused ? "Resume" : "Pause", click: () => { paused = !paused; updateMenu(); } },
    { label: "Purring", type: "checkbox", checked: !muted, click: item => {
      muted = !item.checked;
      window.webContents.send("pet-muted", muted);
    } },
    { type: "separator" },
    { label: "Quit Reena", click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
  return menu;
}

function start() {
  if (process.platform === "darwin") app.dock?.hide();
  pet = new Pet(screen.getPrimaryDisplay().workArea);
  const [x, y] = pet.position();
  window = new BrowserWindow({
    x, y, width: WIDTH, height: HEIGHT, transparent: true, frame: false,
    resizable: false, movable: false, minimizable: false, fullscreenable: false,
    focusable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true,
    show: false, backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"), contextIsolation: true,
      sandbox: true, nodeIntegration: false, backgroundThrottling: false
    }
  });
  window.setAlwaysOnTop(true, "floating");
  if (process.platform === "darwin") window.setVisibleOnAllWorkspaces(true);
  window.webContents.setWindowOpenHandler(() => ({action:"deny"}));
  window.webContents.on("will-navigate", event => event.preventDefault());
  const icon = nativeImage.createFromPath(path.join(__dirname, "tray.png"));
  tray = new Tray(icon.resize({width: 20, height: 20}));
  tray.setToolTip("Reena · Wolfeus LakeHouse");
  updateMenu();

  ipcMain.on("pet-action", (event, action) => {
    if (event.sender !== window.webContents) return;
    if (action === "menu") updateMenu().popup({window});
    if (action === "feed") switchMode("food");
    if (action === "click") {
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => switchMode("toggle"), 350);
    }
  });
  const place = () => {
    if (window.isDestroyed()) return;
    const display = screen.getDisplayMatching(window.getBounds());
    pet.place(display.workArea);
    window.setPosition(...pet.position());
  };
  for (const event of ["display-added", "display-removed", "display-metrics-changed"]) {
    screen.on(event, place);
  }
  window.once("ready-to-show", () => {
    window.showInactive();
    let previous = performance.now();
    let lastPosition = pet.position();
    timer = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(0.1, (now - previous) / 1000);
      previous = now;
      const cursor = screen.getCursorScreenPoint();
      const moving = !paused && pet.tick(delta, cursor);
      const position = pet.position();
      if (lastPosition[0] !== position[0] || lastPosition[1] !== position[1]) {
        window.setPosition(...position);
        lastPosition = position;
      }
      const px = cursor.x - position[0];
      const py = cursor.y - position[1];
      const inside = px >= 12 && px <= WIDTH - 12 && py >= 20 && py <= HEIGHT - 12;
      if (ignore === inside) {
        ignore = !inside;
        window.setIgnoreMouseEvents(ignore);
      }
      window.webContents.send("pet-frame", {
        mode: pet.mode, facing: pet.facing, moving, paused, age: pet.age
      });
    }, 1000 / 30);
  });
  window.on("closed", () => {
    clearInterval(timer);
    clearTimeout(clickTimer);
    tray.destroy();
    app.quit();
  });
  window.loadFile("index.html");
}
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);
