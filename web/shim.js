// Stands in for the Electron and desktop-browser features the game expects.
(() => {
  const DEFAULTS = { debugMode:false, blockoutMode:false, disableCollisions:false, disableParticles:false,
    mouseSensitivity:"1.1", particleQualityMode:1, disablePostProcessing:true, screenShakeIntensity:35,
    baseFOV:"81", SFXVolume:0.05, musicVolume:1 };
  const load = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('settings')) }; } catch { return { ...DEFAULTS }; } };
  const listeners = {};
  const reply = (channel, data) => setTimeout(() => (listeners[channel] || []).forEach(f => f({}, data)), 0);
  const ipcRenderer = {
    on(channel, fn) { (listeners[channel] ||= []).push(fn); },
    send(channel, arg) {
      if (channel === 'fetch-user-settings') reply('fetch-user-settings-reply', load());
      else if (channel === 'update-user-settings') { try { localStorage.setItem('settings', JSON.stringify(arg)); } catch {} }
      else if (channel === 'list-maps') fetch('../maps/index.json').then(r => r.json()).then(m => reply('list-maps-reply', Object.keys(m)));
      else if (channel === 'get-map-metadata') Promise.all([
          fetch('../maps/index.json').then(r => r.json()),
          fetch(`../maps/${arg.mapName}/metadata.json`).then(r => r.text())
        ]).then(([m, metaData]) => reply('get-map-metadata-reply', { metaData, totalChunks: m[arg.mapName] }));
      // 'fullscreen' and 'get-system-info' have no iOS equivalent.
    }
  };
  window.require = () => ({ ipcRenderer, shell: { openExternal: url => window.open(url) } });

  // iOS has no pointer lock. Fake it so the game's pause logic still works.
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked });
  const change = () => document.dispatchEvent(new Event('pointerlockchange'));
  Element.prototype.requestPointerLock = function () { locked = this; change(); };
  document.exitPointerLock = () => { locked = null; change(); };

  // The game renders at devicePixelRatio / 1.25; cap that at 1x to keep phones cool.
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 1.25 });
})();
