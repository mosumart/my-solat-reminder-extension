/**
 * background.js - Service Worker Utama MySolatReminder
 * Menguruskan Chrome Alarms, Tetingkap Pop-Up Visual, Notifikasi, Had Masa Azan & Kawalan Henti
 */

importScripts('zones.js');

const PRAYER_NAMES = ['imsak', 'subuh', 'syuruk', 'zohor', 'asar', 'maghrib', 'isyak'];
const PRAYER_DISPLAY_NAMES = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  syuruk: 'Syuruk',
  zohor: 'Zohor',
  asar: 'Asar',
  maghrib: 'Maghrib',
  isyak: 'Isyak'
};

chrome.runtime.onInstalled.addListener(async () => {
  console.log('[MySolatReminder] Extension dipasang.');
  await initializeSettings();
  await syncPrayerTimes();
  setupRecurringAlarms();
});

chrome.runtime.onStartup.addListener(async () => {
  console.log('[MySolatReminder] Pelayar dimulakan.');
  await syncPrayerTimes();
  setupRecurringAlarms();
});

/**
 * Menyediakan tetapan lalai
 */
async function initializeSettings() {
  const data = await chrome.storage.local.get(['settings']);
  const defaultSettings = {
    zone: 'WLY01',
    zoneName: 'Kuala Lumpur, Putrajaya',
    audioMode: 'azan',
    azanDuration: 30,
    earlyReminder: true,
    badgeEnabled: true
  };
  await chrome.storage.local.set({ settings: { ...defaultSettings, ...(data.settings || {}) } });
}

/**
 * Tetapkan penggera berkala (Sync setiap 4 jam & kemas kini badge setiap 1 minit)
 */
function setupRecurringAlarms() {
  chrome.alarms.create('sync_prayers_alarm', { periodInMinutes: 240 });
  chrome.alarms.create('update_badge_alarm', { periodInMinutes: 1 });
  updateBadge();
}

/**
 * Pengendali penggera (Chrome Alarms Listener)
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'sync_prayers_alarm') {
    await syncPrayerTimes();
  } else if (alarm.name === 'update_badge_alarm') {
    await updateBadge();
  } else if (alarm.name.startsWith('prayer_early_')) {
    const prayerKey = alarm.name.replace('prayer_early_', '');
    const displayName = PRAYER_DISPLAY_NAMES[prayerKey] || prayerKey;
    showNotification(
      'prayer_early_' + Date.now(),
      'Peringatan Awal Waktu Solat',
      `10 minit lagi menuju waktu solat ${displayName}. Bersiap sedia sebentar ya.`,
      false
    );
  } else if (alarm.name.startsWith('prayer_exact_')) {
    const prayerKey = alarm.name.replace('prayer_exact_', '');
    const displayName = PRAYER_DISPLAY_NAMES[prayerKey] || prayerKey;
    await triggerFullPrayerAlert(displayName);
  }
});

/**
 * Cetuskan amaran penuh waktu solat: Tetingkap Pop-Up Visual + Notifikasi Desktop + Audio
 */
async function triggerFullPrayerAlert(displayName, timeStr = '') {
  // 1. Buka Tetingkap Pop-Up Visual Fizikal di skrin pengguna
  try {
    chrome.windows.create({
      url: `alert.html?prayer=${encodeURIComponent(displayName)}&time=${encodeURIComponent(timeStr)}`,
      type: 'popup',
      width: 400,
      height: 280,
      focused: true
    });
  } catch (err) {
    console.warn('[MySolatReminder] Gagal membuka tetingkap popup:', err);
  }

  // 2. Paparkan Notifikasi Banner Sistem Chrome dengan ID dinamik
  const notifId = 'prayer_alert_' + Date.now();
  showNotification(
    notifId,
    '🕌 Waktu Solat Dah Masuk!',
    `Waktu solat ${displayName} dah masuk beb! Jom tunaikan solat.`,
    true
  );

  // 3. Mainkan Audio Azan / Ding mengikut tetapan pengguna
  const { settings } = await chrome.storage.local.get('settings');
  const audioMode = settings?.audioMode || 'azan';
  const azanDuration = typeof settings?.azanDuration === 'number' ? settings.azanDuration : 30;

  if (audioMode !== 'mute') {
    await playAudioViaOffscreen(audioMode, azanDuration);
  }

  // 4. Kemas kini badge toolbar
  await updateBadge();
}

/**
 * Tunjukkan Chrome Desktop Notification berserta butang henti
 */
function showNotification(notifId, title, message, isUrgent = false) {
  const options = {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: title,
    message: message,
    priority: isUrgent ? 2 : 1,
    requireInteraction: isUrgent
  };

  if (isUrgent) {
    options.buttons = [
      { title: '⏹️ Hentikan Azan' }
    ];
  }

  chrome.notifications.create(notifId, options);
}

// Kawalan Henti Audio melalui Notifikasi Chrome
chrome.notifications.onButtonClicked.addListener(async (notifId) => {
  await stopAudioViaOffscreen();
  chrome.notifications.clear(notifId);
});

chrome.notifications.onClicked.addListener(async (notifId) => {
  await stopAudioViaOffscreen();
  chrome.notifications.clear(notifId);
});

chrome.notifications.onClosed.addListener(async (notifId, byUser) => {
  if (byUser) {
    await stopAudioViaOffscreen();
  }
});

/**
 * Mainkan audio melalui Offscreen Document
 */
async function playAudioViaOffscreen(sound, durationSec = 30) {
  try {
    const offscreenUrl = chrome.runtime.getURL('offscreen.html');
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [offscreenUrl]
    });

    if (existingContexts.length === 0) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['AUDIO_PLAYBACK'],
        justification: 'Memainkan audio peringatan waktu solat'
      });
      await new Promise(resolve => setTimeout(resolve, 250));
    }

    chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'play_audio',
      sound: sound,
      duration: durationSec
    });
  } catch (err) {
    console.warn('[MySolatReminder] Audio playback error:', err);
  }
}

/**
 * Hentikan audio yang sedang dimainkan di latar belakang
 */
async function stopAudioViaOffscreen() {
  try {
    chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'stop_audio'
    });
  } catch (err) {
    console.warn('[MySolatReminder] Gagal hentikan audio:', err);
  }
}

/**
 * Dapatkan data waktu solat dari API (dengan berbilang sumber fallback)
 */
async function fetchPrayerTimesFromAPI(zoneCode) {
  const zoneObj = JAKIM_ZONES.find(z => z.code === zoneCode) || JAKIM_ZONES[0];

  try {
    const res = await fetch(`https://api.waktusolat.app/v2/solat/${zoneCode}`, { cache: 'no-cache' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.prayers && data.prayers.length > 0) {
        const todayPrayer = data.prayers[0];
        const formatSec = (epochSec) => {
          const d = new Date(epochSec * 1000);
          return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        };
        return {
          zone: zoneCode,
          date: new Date().toISOString().slice(0, 10),
          hijri: todayPrayer.hijri || '',
          times: {
            imsak: formatSec(todayPrayer.imsak),
            subuh: formatSec(todayPrayer.fajr),
            syuruk: formatSec(todayPrayer.syuruk),
            zohor: formatSec(todayPrayer.dhuhr),
            asar: formatSec(todayPrayer.asr),
            maghrib: formatSec(todayPrayer.maghrib),
            isyak: formatSec(todayPrayer.isha)
          }
        };
      }
    }
  } catch (e) {
    console.warn('[MySolatReminder] Sumber 1 gagal, cuba sumber 2...', e.message);
  }

  try {
    const res = await fetch(`https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=today&zone=${zoneCode}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.prayerTime && data.prayerTime.length > 0) {
        const item = data.prayerTime[0];
        const cleanTime = (t) => t.slice(0, 5);
        return {
          zone: zoneCode,
          date: new Date().toISOString().slice(0, 10),
          hijri: item.hijri || '',
          times: {
            imsak: cleanTime(item.imsak),
            subuh: cleanTime(item.fajr),
            syuruk: cleanTime(item.syuruk),
            zohor: cleanTime(item.dhuhr),
            asar: cleanTime(item.asr),
            maghrib: cleanTime(item.maghrib),
            isyak: cleanTime(item.isha)
          }
        };
      }
    }
  } catch (e) {
    console.warn('[MySolatReminder] Sumber 2 gagal, cuba sumber 3...', e.message);
  }

  try {
    const city = zoneObj.city || 'Kuala Lumpur';
    const res = await fetch(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=Malaysia&method=17`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.data && data.data.timings) {
        const t = data.data.timings;
        return {
          zone: zoneCode,
          date: new Date().toISOString().slice(0, 10),
          hijri: data.data.date?.hijri?.date || '',
          times: {
            imsak: t.Imsak ? t.Imsak.slice(0, 5) : '05:40',
            subuh: t.Fajr.slice(0, 5),
            syuruk: t.Sunrise.slice(0, 5),
            zohor: t.Dhuhr.slice(0, 5),
            asar: t.Asr.slice(0, 5),
            maghrib: t.Maghrib.slice(0, 5),
            isyak: t.Isha.slice(0, 5)
          }
        };
      }
    }
  } catch (e) {
    console.warn('[MySolatReminder] Sumber 3 gagal...', e.message);
  }

  return null;
}

/**
 * Segerakkan waktu solat dan jadualkan penggera
 */
async function syncPrayerTimes() {
  const { settings, prayerCache } = await chrome.storage.local.get(['settings', 'prayerCache']);
  const zoneCode = settings?.zone || 'WLY01';
  const todayStr = new Date().toISOString().slice(0, 10);

  let prayerData = null;

  const freshData = await fetchPrayerTimesFromAPI(zoneCode);
  if (freshData) {
    prayerData = freshData;
    await chrome.storage.local.set({
      prayerCache: {
        ...freshData,
        lastSync: Date.now()
      }
    });
  } else if (prayerCache && prayerCache.zone === zoneCode && prayerCache.times) {
    prayerData = prayerCache;
  } else {
    prayerData = {
      zone: zoneCode,
      date: todayStr,
      hijri: '',
      times: {
        imsak: '05:42',
        subuh: '05:52',
        syuruk: '07:02',
        zohor: '13:08',
        asar: '16:30',
        maghrib: '19:05',
        isyak: '20:17'
      }
    };
  }

  await schedulePrayerAlarms(prayerData, settings);
  await updateBadge();
}

/**
 * Jadualkan Chrome Alarms bagi setiap waktu solat hari ini
 */
async function schedulePrayerAlarms(prayerData, settings) {
  const alarms = await chrome.alarms.getAll();
  for (const a of alarms) {
    if (a.name.startsWith('prayer_')) {
      await chrome.alarms.clear(a.name);
    }
  }

  if (!prayerData || !prayerData.times) return;

  const now = new Date();
  const times = prayerData.times;
  const earlyEnabled = settings?.earlyReminder !== false;

  const farduPrayers = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'];

  for (const p of farduPrayers) {
    const timeStr = times[p];
    if (!timeStr) continue;

    const [h, m] = timeStr.split(':').map(Number);
    const prayerTime = new Date();
    prayerTime.setHours(h, m, 0, 0);

    const prayerMs = prayerTime.getTime();
    const nowMs = now.getTime();

    if (prayerMs > nowMs) {
      chrome.alarms.create(`prayer_exact_${p}`, {
        when: prayerMs
      });
    }

    if (earlyEnabled) {
      const earlyMs = prayerMs - 10 * 60 * 1000;
      if (earlyMs > nowMs) {
        chrome.alarms.create(`prayer_early_${p}`, {
          when: earlyMs
        });
      }
    }
  }
}

/**
 * Kemas kini badge pada ikon toolbar Chrome
 */
async function updateBadge() {
  try {
    const { settings, prayerCache } = await chrome.storage.local.get(['settings', 'prayerCache']);
    if (settings?.badgeEnabled === false || !prayerCache || !prayerCache.times) {
      chrome.action.setBadgeText({ text: '' });
      return;
    }

    const next = getNextPrayerInfo(prayerCache.times);
    if (!next) {
      chrome.action.setBadgeText({ text: '' });
      return;
    }

    let badgeText = '';
    if (next.diffMinutes < 60) {
      badgeText = `${next.diffMinutes}m`;
    } else {
      const hours = Math.floor(next.diffMinutes / 60);
      badgeText = `${hours}h`;
    }

    chrome.action.setBadgeText({ text: badgeText });
    chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
  } catch (err) {
    console.warn('[MySolatReminder] Gagal kemas kini badge:', err);
  }
}

/**
 * Cari maklumat waktu solat yang seterusnya
 */
function getNextPrayerInfo(times) {
  const now = new Date();
  const farduPrayers = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'];

  for (const p of farduPrayers) {
    const timeStr = times[p];
    if (!timeStr) continue;

    const [h, m] = timeStr.split(':').map(Number);
    const target = new Date();
    target.setHours(h, m, 0, 0);

    const diffMs = target.getTime() - now.getTime();
    if (diffMs > 0) {
      const diffMinutes = Math.ceil(diffMs / 60000);
      return {
        key: p,
        name: PRAYER_DISPLAY_NAMES[p],
        time: timeStr,
        diffMinutes: diffMinutes,
        targetTime: target.getTime()
      };
    }
  }

  const subuhStr = times.subuh || '05:50';
  const [h, m] = subuhStr.split(':').map(Number);
  const tomorrowSubuh = new Date();
  tomorrowSubuh.setDate(tomorrowSubuh.getDate() + 1);
  tomorrowSubuh.setHours(h, m, 0, 0);

  const diffMs = tomorrowSubuh.getTime() - now.getTime();
  const diffMinutes = Math.ceil(diffMs / 60000);

  return {
    key: 'subuh',
    name: 'Subuh (Esok)',
    time: subuhStr,
    diffMinutes: diffMinutes,
    targetTime: tomorrowSubuh.getTime()
  };
}

// Mendengar mesej daripada popup.js atau alert.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'refresh_prayers') {
    syncPrayerTimes().then(() => sendResponse({ success: true }));
    return true;
  }
  if (request.action === 'play_test_sound') {
    const { sound, duration } = request;
    playAudioViaOffscreen(sound || 'azan', duration || 30).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  if (request.action === 'stop_global_audio') {
    stopAudioViaOffscreen().then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  if (request.action === 'simulate_alert') {
    triggerFullPrayerAlert(request.prayer || 'Asar', request.time || '4:30 PM').then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
});
