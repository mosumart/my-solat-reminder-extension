/**
 * zones.js - Senarai Lengkap Zon Waktu Solat JAKIM Malaysia & Geolocation Mapping
 * MySolatReminder Google Chrome Extension
 */

const JAKIM_ZONES = [
  // WILAYAH PERSEKUTUAN
  { code: 'WLY01', state: 'Wilayah Persekutuan', name: 'Kuala Lumpur, Putrajaya', lat: 3.1390, lon: 101.6869, city: 'Kuala Lumpur' },
  { code: 'WLY02', state: 'Wilayah Persekutuan', name: 'Labuan', lat: 5.2831, lon: 115.2308, city: 'Labuan' },

  // SELANGOR
  { code: 'SGR01', state: 'Selangor', name: 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam', lat: 3.0738, lon: 101.5183, city: 'Shah Alam' },
  { code: 'SGR02', state: 'Selangor', name: 'Kuala Selangor, Sabak Bernam', lat: 3.3441, lon: 101.2505, city: 'Kuala Selangor' },
  { code: 'SGR03', state: 'Selangor', name: 'Klang, Kuala Langat', lat: 3.0449, lon: 101.4456, city: 'Klang' },

  // JOHOR
  { code: 'JHR01', state: 'Johor', name: 'Pulau Aur dan Pulau Pemanggil', lat: 2.4500, lon: 104.5000, city: 'Mersing' },
  { code: 'JHR02', state: 'Johor', name: 'Johor Bahru, Kota Tinggi, Kulai', lat: 1.4927, lon: 103.7414, city: 'Johor Bahru' },
  { code: 'JHR03', state: 'Johor', name: 'Kluang, Pontian', lat: 2.0251, lon: 103.3328, city: 'Kluang' },
  { code: 'JHR04', state: 'Johor', name: 'Batu Pahat, Muar, Segamat, Tangkak', lat: 1.8548, lon: 102.9325, city: 'Muar' },

  // KEDAH
  { code: 'KDH01', state: 'Kedah', name: 'Kota Setar, Kubang Pasu, Pokok Sena', lat: 6.1210, lon: 100.3601, city: 'Alor Setar' },
  { code: 'KDH02', state: 'Kedah', name: 'Kuala Muda, Yan, Pendang', lat: 5.6436, lon: 100.4878, city: 'Sungai Petani' },
  { code: 'KDH03', state: 'Kedah', name: 'Padang Terap, Sik', lat: 5.8236, lon: 100.7454, city: 'Sik' },
  { code: 'KDH04', state: 'Kedah', name: 'Baling', lat: 5.6775, lon: 100.9169, city: 'Baling' },
  { code: 'KDH05', state: 'Kedah', name: 'Bandar Baharu, Kulim', lat: 5.3718, lon: 100.5562, city: 'Kulim' },
  { code: 'KDH06', state: 'Kedah', name: 'Langkawi', lat: 6.3500, lon: 99.8000, city: 'Langkawi' },
  { code: 'KDH07', state: 'Kedah', name: 'Puncak Gunung Jerai', lat: 5.7950, lon: 100.4350, city: 'Yan' },

  // KELANTAN
  { code: 'KTN01', state: 'Kelantan', name: 'Bachok, Kota Bharu, Machang, Pasir Mas, Pasir Puteh, Tanah Merah, Tumpat, Kuala Krai, Mukim Chiku', lat: 6.1254, lon: 102.2386, city: 'Kota Bharu' },
  { code: 'KTN03', state: 'Kelantan', name: 'Gua Musang (Daerah Galas Dan Bertam), Jeli', lat: 4.8823, lon: 101.9686, city: 'Gua Musang' },

  // MELAKA
  { code: 'MLK01', state: 'Melaka', name: 'Seluruh Negeri Melaka', lat: 2.1896, lon: 102.2501, city: 'Bandar Melaka' },

  // NEGERI SEMBILAN
  { code: 'NGS01', state: 'Negeri Sembilan', name: 'Tampin, Jempol', lat: 2.7667, lon: 102.3000, city: 'Kuala Pilah' },
  { code: 'NGS02', state: 'Negeri Sembilan', name: 'Jelebu, Kuala Pilah, Port Dickson, Rembau, Seremban', lat: 2.7258, lon: 101.9424, city: 'Seremban' },

  // PAHANG
  { code: 'PHG01', state: 'Pahang', name: 'Pulau Tioman', lat: 2.7904, lon: 104.1698, city: 'Tioman' },
  { code: 'PHG02', state: 'Pahang', name: 'Kuantan, Pekan, Rompin, Muadzam Shah', lat: 3.8077, lon: 103.3260, city: 'Kuantan' },
  { code: 'PHG03', state: 'Pahang', name: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka', lat: 3.4506, lon: 102.4175, city: 'Temerloh' },
  { code: 'PHG04', state: 'Pahang', name: 'Bentong, Lipis, Raub', lat: 3.5222, lon: 101.9085, city: 'Bentong' },
  { code: 'PHG05', state: 'Pahang', name: 'Genting Sempah, Janda Baik, Bukit Tinggi', lat: 3.3500, lon: 101.7833, city: 'Bentong' },
  { code: 'PHG06', state: 'Pahang', name: 'Cameron Highlands, Genting Highlands, Bukit Fraser', lat: 4.4721, lon: 101.3806, city: 'Tanah Rata' },

  // PERAK
  { code: 'PRK01', state: 'Perak', name: 'Tapah, Slim River, Tanjung Malim', lat: 3.6833, lon: 101.5167, city: 'Tanjung Malim' },
  { code: 'PRK02', state: 'Perak', name: 'Kuala Kangsar, Sg. Siput, Ipoh, Batu Gajah, Kampar', lat: 4.5975, lon: 101.0901, city: 'Ipoh' },
  { code: 'PRK03', state: 'Perak', name: 'Lenggong, Pengkalan Hulu, Grik', lat: 5.4333, lon: 101.0333, city: 'Gerik' },
  { code: 'PRK04', state: 'Perak', name: 'Temengor, Belum', lat: 5.5167, lon: 101.3500, city: 'Belum' },
  { code: 'PRK05', state: 'Perak', name: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor', lat: 4.0259, lon: 101.0178, city: 'Teluk Intan' },
  { code: 'PRK06', state: 'Perak', name: 'Selama, Taiping, Bagan Serai, Parit Buntar', lat: 4.8500, lon: 100.7333, city: 'Taiping' },
  { code: 'PRK07', state: 'Perak', name: 'Bukit Larut', lat: 4.8622, lon: 100.7925, city: 'Taiping' },

  // PERLIS
  { code: 'PLS01', state: 'Perlis', name: 'Kangar, Padang Besar, Arau', lat: 6.4449, lon: 100.2048, city: 'Kangar' },

  // PULAU PINANG
  { code: 'PNG01', state: 'Pulau Pinang', name: 'Seluruh Negeri Pulau Pinang', lat: 5.4141, lon: 100.3288, city: 'Georgetown' },

  // SABAH
  { code: 'SBH01', state: 'Sabah', name: 'Bahagian Sandakan (Timur), Tomanggong, Sukau, Bilit, Samawang, Kota Kinabatangan, Bukit Garam', lat: 5.8402, lon: 118.1179, city: 'Sandakan' },
  { code: 'SBH02', state: 'Sabah', name: 'Beluran, Telupid, Pinangah, Terusan, Kuamut, Bahagian Sandakan (Barat)', lat: 5.8833, lon: 117.5500, city: 'Beluran' },
  { code: 'SBH03', state: 'Sabah', name: 'Lahad Datu, Silabukan, Kunak, Sahabat, Semporna, Tungku, Bahagian Tawau (Timur)', lat: 5.0268, lon: 118.3270, city: 'Lahad Datu' },
  { code: 'SBH04', state: 'Sabah', name: 'Bandar Tawau, Balong, Merotai, Kalabakan, Bahagian Tawau (Barat)', lat: 4.2498, lon: 117.8871, city: 'Tawau' },
  { code: 'SBH05', state: 'Sabah', name: 'Kudat, Kota Marudu, Pitas, Pulau Banggi, Bahagian Kudat', lat: 6.8833, lon: 116.8333, city: 'Kudat' },
  { code: 'SBH06', state: 'Sabah', name: 'Gunung Kinabalu', lat: 6.0753, lon: 116.5583, city: 'Ranau' },
  { code: 'SBH07', state: 'Sabah', name: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan, Bahagian Pantai Barat', lat: 5.9804, lon: 116.0735, city: 'Kota Kinabalu' },
  { code: 'SBH08', state: 'Sabah', name: 'Pensiangan, Keningau, Tambunan, Nabawan, Bahagian Pedalaman (Atas)', lat: 5.3442, lon: 116.1601, city: 'Keningau' },
  { code: 'SBH09', state: 'Sabah', name: 'Beaufort, Kuala Penyu, Sipitang, Tenom, Long Pa Sia, Membakut, Weston, Bahagian Pedalaman (Bawah)', lat: 5.3473, lon: 115.7455, city: 'Beaufort' },

  // SARAWAK
  { code: 'SWK01', state: 'Sarawak', name: 'Limbang, Lawas, Sundar, Trusan', lat: 4.7500, lon: 115.0000, city: 'Limbang' },
  { code: 'SWK02', state: 'Sarawak', name: 'Miri, Niah, Bekenu, Sibuti, Marudi', lat: 4.3995, lon: 113.9914, city: 'Miri' },
  { code: 'SWK03', state: 'Sarawak', name: 'Pandan, Belaga, Suai, Tatau, Sebauh, Bintulu', lat: 3.1667, lon: 113.0333, city: 'Bintulu' },
  { code: 'SWK04', state: 'Sarawak', name: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit', lat: 2.3000, lon: 111.8167, city: 'Sibu' },
  { code: 'SWK05', state: 'Sarawak', name: 'Sarikei, Matu, Julau, Rajang, Daro, Bintangor, Belawai', lat: 2.1167, lon: 111.5167, city: 'Sarikei' },
  { code: 'SWK06', state: 'Sarawak', name: 'Lubok Antu, Sri Aman, Roban, Debak, Betong, Saratok, Kabong', lat: 1.2333, lon: 111.4667, city: 'Sri Aman' },
  { code: 'SWK07', state: 'Sarawak', name: 'Serian, Simunjan, Samarahan, Sebuyau, Meludam', lat: 1.1667, lon: 110.5667, city: 'Kota Samarahan' },
  { code: 'SWK08', state: 'Sarawak', name: 'Kuching, Bau, Lundu, Sematan', lat: 1.5533, lon: 110.3592, city: 'Kuching' },
  { code: 'SWK09', state: 'Sarawak', name: 'Zon Khas (Kampung Matang)', lat: 1.6000, lon: 110.2667, city: 'Kuching' },

  // TERENGGANU
  { code: 'TRG01', state: 'Terengganu', name: 'Kuala Terengganu, Marang, Kuala Nerus', lat: 5.3117, lon: 103.1324, city: 'Kuala Terengganu' },
  { code: 'TRG02', state: 'Terengganu', name: 'Besut, Setiu', lat: 5.8333, lon: 102.5500, city: 'Jertih' },
  { code: 'TRG03', state: 'Terengganu', name: 'Hulu Terengganu', lat: 5.0667, lon: 103.0167, city: 'Kuala Berang' },
  { code: 'TRG04', state: 'Terengganu', name: 'Dungun, Kemaman', lat: 4.7750, lon: 103.4167, city: 'Chukai' }
];

/**
 * Formula Haversine untuk mencari zon JAKIM terdekat berdasarkan koordinat GPS
 */
function findNearestZone(lat, lon) {
  let closest = JAKIM_ZONES[0];
  let minDistance = Infinity;

  const R = 6371; // Radius bumi dalam km
  const toRad = deg => (deg * Math.PI) / 180;

  for (const zone of JAKIM_ZONES) {
    const dLat = toRad(zone.lat - lat);
    const dLon = toRad(zone.lon - lon);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) * Math.cos(toRad(zone.lat)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    if (distance < minDistance) {
      minDistance = distance;
      closest = zone;
    }
  }

  return closest;
}

// Export untuk module persekitaran browser / worker
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { JAKIM_ZONES, findNearestZone };
}

