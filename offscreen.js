/**
 * offscreen.js - Audio Player untuk Manifest V3 Chrome Extension
 * Memainkan fail audio berkualiti melalui audio.js dengan sokongan Had Masa & Henti
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== 'offscreen') return;

  if (message.action === 'play_audio') {
    const soundType = message.sound || 'ding';
    const duration = typeof message.duration === 'number' ? message.duration : 30;
    if (typeof playSound === 'function') {
      playSound(soundType, duration);
    }
    sendResponse({ success: true, played: soundType, duration: duration });
  } else if (message.action === 'stop_audio') {
    if (typeof stopSound === 'function') {
      stopSound();
    }
    sendResponse({ success: true, stopped: true });
  }
  return true;
});
