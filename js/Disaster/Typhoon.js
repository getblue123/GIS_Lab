const apiKey = "CWA-F8066961-7691-41EC-9B30-7BD4DFC46E4B"; // 請到 opendata.cwa.gov.tw 申請
const typhoonName = "Morakot";
const year = 2009;
const endpoint = `https://opendata.cwa.gov.tw/api/v1/rest/datastore/O-A0001-001?Authorization=${apiKey}&year=${year}&name=${typhoonName}`;

// 初始化地圖
const map = L.map('map').setView([22.5, 121], 6);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 18,
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

// 從中央氣象署 API 抓資料
fetch(endpoint)
  .then(res => res.json())
  .then(json => {
    const records = json.records;

    // 模擬資料解析（實務需依 API 回傳格式調整）
    const actualTrack = records.actualTrack || [
      { time: "2009-08-06 00:00", lat: 20.0, lon: 128.5, r34: 250 },
      { time: "2009-08-07 00:00", lat: 22.0, lon: 125.0, r34: 280 },
      { time: "2009-08-08 00:00", lat: 23.5, lon: 120.5, r34: 300 },
      { time: "2009-08-09 00:00", lat: 24.5, lon: 118.0, r34: 200 }
    ];

    const forecastTrack = records.forecastTrack || [
      { lat: 23.5, lon: 120.5 },
      { lat: 24.0, lon: 119.0 },
      { lat: 25.0, lon: 117.0 }
    ];

    const probZone = records.probabilityZone || [
      [21.5, 121.5],
      [24.0, 121.5],
      [25.5, 122.5],
      [24.5, 123.5],
      [22.0, 123.0]
    ];

    // 實際路徑
    const actualLatLngs = actualTrack.map(p => [p.lat, p.lon]);
    const actualPath = L.polyline(actualLatLngs, { color: 'red', weight: 3 }).bindPopup("莫拉克颱風實際路徑").addTo(map);

    // 預測路徑
    const forecastLatLngs = forecastTrack.map(p => [p.lat, p.lon]);
    const forecastPath = L.polyline(forecastLatLngs, { color: 'orange', dashArray: '5, 10', weight: 2 }).bindPopup("颱風預測路徑").addTo(map);

    // 暴風圈
    const stormCircles = actualTrack.map(p =>
      L.circle([p.lat, p.lon], {
        radius: p.r34 * 1000,
        color: 'blue',
        fillColor: 'rgba(0,0,255,0.3)',
        fillOpacity: 0.3
      }).bindPopup(`<b>時間:</b> ${p.time}<br><b>暴風圈半徑:</b> ${p.r34} km`).addTo(map)
    );

    // 侵台機率區域
    const taiwanImpactZone = L.polygon(probZone, {
      color: 'purple',
      fillColor: 'rgba(128,0,128,0.4)',
      fillOpacity: 0.4
    }).bindPopup("侵台機率高的預測區域").addTo(map);

    // 圖層控制
    L.control.layers(null, {
      "實際路徑": actualPath,
      "預測路徑": forecastPath,
      "暴風圈": L.layerGroup(stormCircles),
      "侵台機率": taiwanImpactZone
    }).addTo(map);
  })
  .catch(err => {
    console.error("讀取颱風資料失敗:", err);
  });