// Gives the game the same native objects the Android wrapper provided.
(function () {
  const post = (m) => window.webkit.messageHandlers.native.postMessage(m);
  window.AndroidHaptics = { vibrate: (json) => post({ type: 'haptic', pattern: JSON.parse(json) }) };
  window.AndroidPhoto = { save: (url) => post({ type: 'photo', data: url }) };
  window.AndroidScreen = { set: (mode) => post({ type: 'orient', mode: mode }) };
  // iOS asks for motion access per launch and only from a tap. Re-request if tilt was left on.
  addEventListener('click', function once() {
    try {
      const o = JSON.parse(localStorage.getItem('mayday-fields-opt') || '{}');
      if (o.tilt && window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
        DeviceOrientationEvent.requestPermission().catch(() => {});
      }
    } catch (e) {}
    removeEventListener('click', once, true);
  }, true);
})();
