# MySolatReminder

Chrome extension untuk peringatan waktu solat dan mainan audio notifikasi/azan.

## Struktur Fail

* `manifest.json` — Konfigurasi utama Chrome extension
* `background.js` — Skrip latar belakang (*service worker*)
* `popup.html`, `popup.js`, `popup.css` — Antaramuka *popup* extension
* `alert.html`, `alert.js` — Paparan notifikasi / makluman peringatan
* `audio.js`, `offscreen.html`, `offscreen.js` — Pengurusan mainan audio di latar belakang
* `zones.js` — Senarai zon / kawasan waktu solat
* `icons/` — Ikon extension (`icon16.png`, `icon48.png`, `icon128.png`)
* `assets/` — Fail audio (`azan.mp3`, `azan.wav`, `ding.wav`)

## Cara Pasang Secara Manual (Load Unpacked)

1. Muat turun repositori ini (**Code → Download ZIP**) dan *extract* ke dalam folder di komputer anda (pastikan fail `manifest.json` berada di dalam folder projek yang di-*extract*).
2. Buka Google Chrome dan pergi ke `chrome://extensions/`.
3. Aktifkan **Developer mode** di bahagian kanan atas.
4. Klik **Load unpacked** dan pilih folder extension tersebut.
5. Extension **MySolatReminder** akan muncul pada *toolbar* Chrome anda.
