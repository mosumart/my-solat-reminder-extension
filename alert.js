/**
 * alert.js - Logik Tetingkap Pop-Up Visual Masuk Waktu
 * MySolatReminder Google Chrome Extension
 */

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const prayerName = params.get('prayer') || 'Solat';
  const prayerTime = params.get('time') || '';

  const elName = document.getElementById('prayerName');
  if (elName) {
    elName.textContent = `${prayerName.toUpperCase()} ${prayerTime ? '(' + prayerTime + ')' : ''}`;
  }

  const btnStop = document.getElementById('btnStopAlert');
  if (btnStop) {
    btnStop.addEventListener('click', stopAndClose);
  }

  // Boleh tekan kekunci Escape atau Space untuk henti & tutup
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === ' ') {
      stopAndClose();
    }
  });

  // Hentikan audio jika tetingkap ditutup pengguna
  window.addEventListener('beforeunload', () => {
    chrome.runtime.sendMessage({ action: 'stop_global_audio' });
  });
});

function stopAndClose() {
  chrome.runtime.sendMessage({ action: 'stop_global_audio' }, () => {
    window.close();
  });
}

