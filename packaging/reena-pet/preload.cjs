const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("reena", {
  frame: callback => ipcRenderer.on("pet-frame", (_event, state) => callback(state)),
  muted: callback => ipcRenderer.on("pet-muted", (_event, muted) => callback(muted)),
  action: name => ipcRenderer.send("pet-action", name)
});