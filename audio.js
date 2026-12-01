/**
 * audio.js - Pengurus Audio Berpusat MySolatReminder
 * Memainkan audio Ding Chime & Azan Al-Aqsa dengan sokongan Had Masa & Fade-Out
 */

let activeAudio = null;
let stopTimer = null;
let fadeInterval = null;

/**
 * Memainkan fail audio berdasarkan mod dan had masa yang dipilih
 * @param {'ding'|'azan'|'mute'} type 
 * @param {number} durationLimitSec - Had masa dalam saat (0 = tiada had / penuh, lalai 30s untuk azan)
 * @returns {HTMLAudioElement|null}
 */
function playSound(type = 'ding', durationLimitSec = 30) {
  try {
    // Hentikan sebarang audio dan timer yang sedang berjalan
    stopSound();

    if (type === 'mute') return null;

    const fileName = type === 'azan' ? 'assets/azan.mp3' : 'assets/ding.wav';
    const audioUrl = chrome.runtime.getURL(fileName);

    activeAudio = new Audio(audioUrl);
    activeAudio.volume = 1.0;

    const playPromise = activeAudio.play();
    if (playPromise !== undefined) {
      playPromise.catch(err => {
        console.warn('[MySolatReminder] Gagal memainkan audio utama, mencuba fallback...', err);
        if (type === 'azan') {
          try {
            activeAudio = new Audio(chrome.runtime.getURL('assets/azan.wav'));
            activeAudio.play().catch(() => playFallbackBeep(type));
            setupAutoStop(activeAudio, durationLimitSec);
            return;
          } catch (e) {
            // Lanjut ke fallback synthesizer
          }
        }
        playFallbackBeep(type);
      });
    }

    // Tetapkan had masa (hanya untuk Azan jika durationLimitSec > 0)
    if (type === 'azan' && durationLimitSec > 0) {
      setupAutoStop(activeAudio, durationLimitSec);
    }

    return activeAudio;
  } catch (err) {
    console.warn('[MySolatReminder] Ralat memulakan audio:', err);
    playFallbackBeep(type);
    return null;
  }
}

/**
 * Pengendali had masa automatik dengan peralihan volum lembut (fade-out)
 */
function setupAutoStop(audioElement, durationSec) {
  if (!audioElement || durationSec <= 0) return;

  const fadeDurationMs = 2500; // 2.5 saat untuk fade-out
  const stopTimeMs = durationSec * 1000;
  const fadeStartMs = Math.max(500, stopTimeMs - fadeDurationMs);

  // Mula fade-out 2.5 saat sebelum tamat
  stopTimer = setTimeout(() => {
    let currentVol = audioElement.volume;
    const stepInterval = 100;
    const totalSteps = fadeDurationMs / stepInterval;
    const volStep = currentVol / totalSteps;

    fadeInterval = setInterval(() => {
      if (!activeAudio) {
        clearInterval(fadeInterval);
        return;
      }
      currentVol = Math.max(0, currentVol - volStep);
      try {
        activeAudio.volume = currentVol;
      } catch (e) {}

      if (currentVol <= 0.05) {
        clearInterval(fadeInterval);
        stopSound();
      }
    }, stepInterval);
  }, fadeStartMs);
}

/**
 * Hentikan audio semasa serta-merta
 */
function stopSound() {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (fadeInterval) {
    clearInterval(fadeInterval);
    fadeInterval = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio.volume = 1.0;
    } catch (e) {
      // Abaikan ralat
    }
    activeAudio = null;
  }
}

/**
 * Sandaran kecemasan jika pelayar menyekat elemen HTMLAudio
 */
function playFallbackBeep(type) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(type === 'azan' ? 392 : 880, now);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (type === 'azan' ? 2.5 : 1.2));

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + (type === 'azan' ? 2.6 : 1.3));
  } catch (err) {
    console.error('Fallback synthesizer error:', err);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { playSound, stopSound };
}
