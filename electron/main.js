/* main.js: pembungkus Electron. Memuat src/index.html sebagai aplikasi Windows.
 * Bedanya dengan membuka di browser:
 *  - tidak ditunda saat jendela di-minimize (backgroundThrottling: false)
 *  - komputer tidak masuk mode sleep selama aplikasi jalan (powerSaveBlocker)
 *  - suara boleh berbunyi tanpa klik dulu
 *  - tombol close menyembunyikan ke tray, bukan menutup; keluar lewat menu tray
 *  - alat pengembang (F12) dimatikan di versi terpasang agar kunci jadwal tidak mudah dilewati
 *  - bisa dijalankan otomatis saat Windows menyala (menu tray)
 */
const { app, BrowserWindow, Tray, Menu, powerSaveBlocker, nativeImage } = require("electron");
const path = require("path");

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

if (!app.requestSingleInstanceLock()) app.quit();

let win = null, tray = null, quitting = false;

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 420, minHeight: 500,
    title: "Bel Sekolah",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      backgroundThrottling: false,
      // Di versi terpasang, alat pengembang dimatikan agar kunci jadwal tidak mudah dilewati.
      devTools: !app.isPackaged
    }
  });
  win.loadFile(path.join(__dirname, "..", "src", "index.html"));
  win.on("close", function (e) {
    if (quitting) return;
    e.preventDefault();
    win.hide();
  });
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    { label: "Buka Bel Sekolah", click: showWindow },
    {
      label: "Jalankan saat Windows menyala", type: "checkbox",
      checked: app.getLoginItemSettings().openAtLogin,
      click: function (item) { app.setLoginItemSettings({ openAtLogin: item.checked }); }
    },
    { type: "separator" },
    { label: "Keluar (bel berhenti)", click: function () { quitting = true; app.quit(); } }
  ]);
}

app.whenReady().then(function () {
  // Cegah komputer sleep selama aplikasi berjalan. Layar tetap boleh mati.
  powerSaveBlocker.start("prevent-app-suspension");
  if (app.isPackaged) Menu.setApplicationMenu(null);
  createWindow();

  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "..", "build", "icon.png")).resize({ width: 16, height: 16 }));
  tray.setToolTip("Bel Sekolah (berjalan di latar belakang)");
  tray.setContextMenu(buildTrayMenu());
  tray.on("click", showWindow);
});

app.on("second-instance", showWindow);
app.on("before-quit", function () { quitting = true; });
