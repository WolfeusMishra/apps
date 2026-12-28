const {app,BrowserWindow,Menu,shell}=require('electron');
const path=require('node:path');
app.whenReady().then(()=>{
  Menu.setApplicationMenu(null);
  const win=new BrowserWindow({width:1280,height:720,minWidth:960,minHeight:540,backgroundColor:'#10162a',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
  win.loadFile(path.join(__dirname,'game','index.html'));
  win.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);return {action:'deny'}});
  app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)win.show()});
});
app.on('window-all-closed',()=>app.quit());
