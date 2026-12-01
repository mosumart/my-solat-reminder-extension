/**
 * popup.js - Logik Interaksi UI Antarmuka MySolatReminder
 * Menguruskan Countdown Langsung, Pilihan Zon, Had Masa Azan, Butang Henti Kekal & Simulasi
 */

const PRAYER_KEYS = ['imsak', 'subuh', 'syuruk', 'zohor', 'asar', 'maghrib', 'isyak'];
const PRAYER_NAMES_MS = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  syuruk: 'Syuruk',
  zohor: 'Zohor',
  asar: 'Asar',
  maghrib: 'Maghrib',
  isyak: 'Isyak'
};

let currentTimes = null;
let countdownInterval = null;
let isAudioPlaying = false;

document.addEventListener('DOMContentLoaded', async () => {
  initZoneSelectDropdown();
  await loadStateAndRender();
  setupEventListeners();
  startCountdownTimer();
});

/**
 * Inisialisasi senarai dropdown zon mengikut negeri
 */
function initZoneSelectDropdown() {
  const select = document.getElementById('zoneSelect');
  if (!select || typeof JAKIM_ZONES === 'undefined') return;

  select.innerHTML = '';

  const states = {};
  JAKIM_ZONES.forEach(z => {
    if (!states[z.state]) states[z.state] = [];
    states[z.state].push(z);
  });

  for (const [stateName, zones] of Object.entries(states)) {
    const optGroup = document.createElement('optgroup');
    optGroup.label = stateName;

    zones.forEach(z => {
      const opt = document.createElement('option');
      opt.value = z.code;
      opt.textContent = `${z.code} - ${z.name}`;
      optGroup.appendChild(opt);
    });

    select.appendChild(optGroup);
  }
}

/**
 * Muatkan tetapan dan data waktu solat dari chrome.storage
 */
async function loadStateAndRender() {
  const data = await chrome.storage.local.get(['settings', 'prayerCache']);
  const settings = data.settings || {
    zone: 'WLY01',
    zoneName: 'Kuala Lumpur, Putrajaya',
    audioMode: 'azan',
    azanDuration: 30,
    earlyReminder: true
  };

  const badge = document.getElementById('currentZoneBadge');
  const name = document.getElementById('currentZoneName');
  const select = document.getElementById('zoneSelect');

  if (badge) badge.textContent = settings.zone;
  if (name) name.textContent = settings.zoneName;
  if (select) select.value = settings.zone;

  const audioMode = settings.audioMode || 'azan';
  const radio = document.querySelector(`input[name="audioMode"][value="${audioMode}"]`);
  if (radio) radio.checked = true;

  const selDuration = document.getElementById('selAzanDuration');
  const durationContainer = document.getElementById('azanDurationContainer');
  if (selDuration) {
    selDuration.value = String(typeof settings.azanDuration === 'number' ? settings.azanDuration : 30);
  }
  if (durationContainer) {
    if (audioMode === 'azan') {
      durationContainer.classList.remove('hidden');
    } else {
      durationContainer.classList.add('hidden');
    }
  }

  const chkEarly = document.getElementById('chkEarlyReminder');
  if (chkEarly) chkEarly.checked = settings.earlyReminder !== false;

  renderDates(data.prayerCache?.hijri);

  if (data.prayerCache && data.prayerCache.times) {
    currentTimes = data.prayerCache.times;
    renderSchedule(currentTimes);
    updateHeroCountdown();
  } else {
    refreshFromBackground();
  }
}

function renderDates(hijriStr) {
  const now = new Date();
  const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
  const masihiFormatted = now.toLocaleDateString('ms-MY', options);

  const txtMasihi = document.getElementById('txtMasihiDate');
  const txtHijri = document.getElementById('txtHijriDate');

  if (txtMasihi) txtMasihi.textContent = masihiFormatted;
  if (txtHijri) {
    txtHijri.textContent = hijriStr ? `${hijriStr} H` : 'Malaysia';
  }
}

function formatTo12Hour(time24) {
  if (!time24 || typeof time24 !== 'string') return '--:--';
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
}

function renderSchedule(times) {
  if (!times) return;

  PRAYER_KEYS.forEach(p => {
    const el = document.getElementById(`time${p.charAt(0).toUpperCase() + p.slice(1)}`);
    if (el && times[p]) {
      el.textContent = formatTo12Hour(times[p]);
    }
  });
}

function updateHeroCountdown() {
  if (!currentTimes) return;

  const now = new Date();
  const farduPrayers = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'];
  let nextPrayer = null;

  for (const p of farduPrayers) {
    const timeStr = currentTimes[p];
    if (!timeStr) continue;

    const [h, m] = timeStr.split(':').map(Number);
    const prayerDate = new Date();
    prayerDate.setHours(h, m, 0, 0);

    const diff = prayerDate.getTime() - now.getTime();
    if (diff > 0) {
      nextPrayer = {
        key: p,
        name: PRAYER_NAMES_MS[p],
        time12: formatTo12Hour(timeStr),
        targetMs: prayerDate.getTime()
      };
      break;
    }
  }

  if (!nextPrayer) {
    const subuhStr = currentTimes.subuh || '05:52';
    const [h, m] = subuhStr.split(':').map(Number);
    const tomorrowSubuh = new Date();
    tomorrowSubuh.setDate(tomorrowSubuh.getDate() + 1);
    tomorrowSubuh.setHours(h, m, 0, 0);

    nextPrayer = {
      key: 'subuh',
      name: 'Subuh (Esok)',
      time12: formatTo12Hour(subuhStr),
      targetMs: tomorrowSubuh.getTime()
    };
  }

  const heroName = document.getElementById('heroPrayerName');
  const heroTime = document.getElementById('heroTargetTime');
  if (heroName) heroName.textContent = nextPrayer.name;
  if (heroTime) heroTime.textContent = nextPrayer.time12;

  const diffMs = Math.max(0, nextPrayer.targetMs - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const cdHours = document.getElementById('cdHours');
  const cdMinutes = document.getElementById('cdMinutes');
  const cdSeconds = document.getElementById('cdSeconds');

  if (cdHours) cdHours.textContent = String(hours).padStart(2, '0');
  if (cdMinutes) cdMinutes.textContent = String(minutes).padStart(2, '0');
  if (cdSeconds) cdSeconds.textContent = String(seconds).padStart(2, '0');

  document.querySelectorAll('.prayer-row').forEach(row => {
    if (row.getAttribute('data-prayer') === nextPrayer.key) {
      row.classList.add('active');
    } else {
      row.classList.remove('active');
    }
  });
}

function startCountdownTimer() {
  if (countdownInterval) clearInterval(countdownInterval);
  countdownInterval = setInterval(() => {
    updateHeroCountdown();
  }, 1000);
}

function showLocationToast(message, type = 'info', duration = 4000) {
  const toast = document.getElementById('locationStatusToast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `location-toast ${type}`;
  toast.classList.remove('hidden');

  if (duration > 0) {
    setTimeout(() => {
      toast.classList.add('hidden');
    }, duration);
  }
}

function setupEventListeners() {
  // 1. Butang Segerak (Refresh)
  const btnRefresh = document.getElementById('btnRefresh');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', async () => {
      btnRefresh.classList.add('rotating');
      await refreshFromBackground();
      setTimeout(() => btnRefresh.classList.remove('rotating'), 800);
    });
  }

  // 2. Butang Henti Kekal (Permanent Stop Button)
  const btnGlobalStop = document.getElementById('btnGlobalStop');
  if (btnGlobalStop) {
    btnGlobalStop.addEventListener('click', () => {
      stopAllAudio();
      showLocationToast('⏹️ Semua alert & audio telah dimatikan.', 'info', 3000);
    });
  }

  // 3. Butang Auto Lokasi GPS / IP Fallback
  const btnAutoLocation = document.getElementById('btnAutoLocation');
  if (btnAutoLocation) {
    btnAutoLocation.addEventListener('click', handleSmartLocation);
  }

  // 4. Togol Buka/Tutup Dropdown Zon
  const btnToggleZone = document.getElementById('btnToggleZoneSelect');
  const zoneWrapper = document.getElementById('zoneSelectWrapper');
  if (btnToggleZone && zoneWrapper) {
    btnToggleZone.addEventListener('click', () => {
      zoneWrapper.classList.toggle('hidden');
    });
  }

  // 5. Perubahan Dropdown Zon Manual
  const zoneSelect = document.getElementById('zoneSelect');
  if (zoneSelect) {
    zoneSelect.addEventListener('change', async (e) => {
      const selectedCode = e.target.value;
      const zoneObj = JAKIM_ZONES.find(z => z.code === selectedCode);
      if (!zoneObj) return;

      const { settings } = await chrome.storage.local.get('settings');
      const newSettings = {
        ...(settings || {}),
        zone: zoneObj.code,
        zoneName: zoneObj.name
      };

      await chrome.storage.local.set({ settings: newSettings });

      document.getElementById('currentZoneBadge').textContent = zoneObj.code;
      document.getElementById('currentZoneName').textContent = zoneObj.name;
      zoneWrapper.classList.add('hidden');
      showLocationToast(`Zon ditukar ke ${zoneObj.code} (${zoneObj.name})`, 'info', 3000);

      await refreshFromBackground();
    });
  }

  // 6. Pilihan Radio Audio (Ding / Azan / Mute)
  document.querySelectorAll('input[name="audioMode"]').forEach(radio => {
    radio.addEventListener('change', async (e) => {
      const val = e.target.value;
      const { settings } = await chrome.storage.local.get('settings');
      const newSettings = {
        ...(settings || {}),
        audioMode: val
      };
      await chrome.storage.local.set({ settings: newSettings });
      
      const durationContainer = document.getElementById('azanDurationContainer');
      if (durationContainer) {
        if (val === 'azan') {
          durationContainer.classList.remove('hidden');
        } else {
          durationContainer.classList.add('hidden');
        }
      }

      stopAllAudio();
    });
  });

  // 7. Pemilihan Had Masa Azan
  const selDuration = document.getElementById('selAzanDuration');
  if (selDuration) {
    selDuration.addEventListener('change', async (e) => {
      const durationSec = parseInt(e.target.value, 10);
      const { settings } = await chrome.storage.local.get('settings');
      const newSettings = {
        ...(settings || {}),
        azanDuration: durationSec
      };
      await chrome.storage.local.set({ settings: newSettings });
      showLocationToast(`Had masa Azan ditetapkan kepada ${durationSec > 0 ? durationSec + ' saat' : 'Penuh'}`, 'info', 3000);
    });
  }

  // 8. Togol Peringatan Awal (10 Minit)
  const chkEarly = document.getElementById('chkEarlyReminder');
  if (chkEarly) {
    chkEarly.addEventListener('change', async (e) => {
      const { settings } = await chrome.storage.local.get('settings');
      const newSettings = {
        ...(settings || {}),
        earlyReminder: e.target.checked
      };
      await chrome.storage.local.set({ settings: newSettings });
      chrome.runtime.sendMessage({ action: 'refresh_prayers' });
    });
  }

  // 9. Butang Uji Bunyi
  const btnTestSound = document.getElementById('btnTestSound');
  if (btnTestSound) {
    btnTestSound.addEventListener('click', handleTestSoundClick);
  }

  // 10. Butang Uji Pop-Up Alert Sebenar (Simulasi)
  const btnSimulate = document.getElementById('btnSimulateAlert');
  if (btnSimulate) {
    btnSimulate.addEventListener('click', () => {
      showLocationToast('Memulakan tetingkap alert visual dalam 2 saat...', 'info', 2000);
      setTimeout(() => {
        chrome.runtime.sendMessage({
          action: 'simulate_alert',
          prayer: 'Asar',
          time: '4:30 PM'
        });
      }, 2000);
    });
  }
}

/**
 * Hentikan semua audio (tempatan dan latar belakang)
 */
function stopAllAudio() {
  if (typeof stopSound === 'function') stopSound();
  chrome.runtime.sendMessage({ action: 'stop_global_audio' });
  resetTestSoundButton();
}

/**
 * Kendalikan butang Uji Bunyi
 */
async function handleTestSoundClick() {
  const btn = document.getElementById('btnTestSound');
  const txt = document.getElementById('txtBtnTestSound');

  if (isAudioPlaying) {
    stopAllAudio();
    return;
  }

  const { settings } = await chrome.storage.local.get('settings');
  const checkedRadio = document.querySelector('input[name="audioMode"]:checked');
  const sound = checkedRadio ? checkedRadio.value : 'azan';
  const azanDuration = typeof settings?.azanDuration === 'number' ? settings.azanDuration : 30;

  if (sound === 'mute') {
    showLocationToast('Mod audio adalah Senyap (Mute). Sila pilih Ding atau Azan untuk menguji bunyi.', 'warning', 3500);
    return;
  }

  if (typeof playSound === 'function') {
    const audioObj = playSound(sound, azanDuration);
    isAudioPlaying = true;
    if (btn) btn.classList.add('playing');
    if (txt) txt.textContent = 'Hentikan ⏹️';

    if (audioObj) {
      audioObj.onended = () => {
        resetTestSoundButton();
      };
      audioObj.onerror = () => {
        resetTestSoundButton();
      };
    }
  }
}

function resetTestSoundButton() {
  isAudioPlaying = false;
  const btn = document.getElementById('btnTestSound');
  const txt = document.getElementById('txtBtnTestSound');
  if (btn) btn.classList.remove('playing');
  if (txt) txt.textContent = 'Uji Bunyi';
}

/**
 * Pengesanan Pintar: Cuba GPS terlebih dahulu, jika gagal cuba IP Geolocation
 */
async function handleSmartLocation() {
  const btn = document.getElementById('btnAutoLocation');
  const txtBtn = document.getElementById('txtAutoLocBtn');
  const originalText = txtBtn.textContent;

  txtBtn.textContent = 'Mengesan...';
  btn.disabled = true;
  showLocationToast('Sedang mengesan lokasi semasa anda...', 'info', 0);

  let detectedCoord = null;

  try {
    detectedCoord = await new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('No Geolocation API'));
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, source: 'GPS' }),
        (err) => reject(err),
        { timeout: 3500, enableHighAccuracy: false, maximumAge: 60000 }
      );
    });
  } catch (gpsErr) {
    console.log('[MySolatReminder] GPS peranti tidak aktif, mencuba sandaran IP...', gpsErr.message);
  }

  if (!detectedCoord) {
    try {
      const res = await fetch('https://ipapi.co/json/', { timeout: 3500 });
      if (res.ok) {
        const ipData = await res.json();
        if (ipData && ipData.latitude && ipData.longitude) {
          detectedCoord = {
            lat: parseFloat(ipData.latitude),
            lon: parseFloat(ipData.longitude),
            source: 'Rangkaian IP'
          };
        }
      }
    } catch (ipErr) {
      console.log('[MySolatReminder] IP API 1 gagal, mencuba fallback kedua...', ipErr.message);
    }
  }

  if (!detectedCoord) {
    try {
      const res = await fetch('https://freeipapi.com/api/json', { timeout: 3000 });
      if (res.ok) {
        const freeIp = await res.json();
        if (freeIp && freeIp.latitude && freeIp.longitude) {
          detectedCoord = {
            lat: parseFloat(freeIp.latitude),
            lon: parseFloat(freeIp.longitude),
            source: 'Rangkaian IP'
          };
        }
      }
    } catch (e) {}
  }

  if (detectedCoord && typeof findNearestZone === 'function') {
    const nearest = findNearestZone(detectedCoord.lat, detectedCoord.lon);
    if (nearest) {
      const { settings } = await chrome.storage.local.get('settings');
      const newSettings = {
        ...(settings || {}),
        zone: nearest.code,
        zoneName: nearest.name
      };
      await chrome.storage.local.set({ settings: newSettings });

      document.getElementById('currentZoneBadge').textContent = nearest.code;
      document.getElementById('currentZoneName').textContent = nearest.name;
      const select = document.getElementById('zoneSelect');
      if (select) select.value = nearest.code;

      showLocationToast(`Zon dipadankan (${detectedCoord.source}): ${nearest.code} - ${nearest.name}`, 'info', 4000);
      await refreshFromBackground();
    }
  } else {
    const zoneWrapper = document.getElementById('zoneSelectWrapper');
    if (zoneWrapper) zoneWrapper.classList.remove('hidden');
    showLocationToast('GPS desktop tidak aktif. Sila pilih zon anda daripada senarai pilihan.', 'warning', 5000);
  }

  txtBtn.textContent = originalText;
  btn.disabled = false;
}

/**
 * Panggil background service worker untuk memuat turun jadual terkini
 */
async function refreshFromBackground() {
  const statusEl = document.getElementById('syncStatus');
  if (statusEl) statusEl.textContent = 'Menyegerak...';

  chrome.runtime.sendMessage({ action: 'refresh_prayers' }, async () => {
    const data = await chrome.storage.local.get(['prayerCache']);
    if (data.prayerCache && data.prayerCache.times) {
      currentTimes = data.prayerCache.times;
      renderSchedule(currentTimes);
      renderDates(data.prayerCache.hijri);
      updateHeroCountdown();
    }
    if (statusEl) statusEl.textContent = 'Terkini';
  });
}
