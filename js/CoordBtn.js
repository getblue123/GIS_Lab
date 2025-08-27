let isCoordMode = false;
let coordClickHandler = null;
const coordBtn = document.getElementById('coordToggleBtn');

coordBtn.addEventListener('click', () => {
  isCoordMode = !isCoordMode;
  if (isCoordMode) {
    coordBtn.textContent = '❌ 停用座標查詢';
    coordClickHandler = function (e) {
      const { lat, lng } = e.latlng;
      L.popup()
        .setLatLng(e.latlng)
        .setContent(`📍 ${lng.toFixed(5)}, ${lat.toFixed(5)}`)
        .openOn(map);
    };
    map.on('click', coordClickHandler);
  } else {
    coordBtn.textContent = '📍 啟用座標查詢';
    if (coordClickHandler) {
      map.off('click', coordClickHandler);
      coordClickHandler = null;
    }
    map.closePopup();
  }
});

// TWD97 轉 WGS84 函式 (可直接使用)
function convertTWD97ToWGS84(x, y) {
  const a = 6378137.0;
  const b = 6356752.314245;
  const lon0 = 121 * Math.PI / 180;
  const k0 = 0.9999;
  const dx = 250000;
  const dy = 0;

  let e = Math.pow((1 - Math.pow(b, 2) / Math.pow(a, 2)), 0.5);
  x -= dx;
  y -= dy;

  const M = y / k0;
  const mu = M / (a * (1 - Math.pow(e, 2) / 4.0 - 3 * Math.pow(e, 4) / 64.0 - 5 * Math.pow(e, 6) / 256.0));
  const e1 = (1 - Math.pow((1 - Math.pow(e, 2)), 0.5)) / (1 + Math.pow((1 - Math.pow(e, 2)), 0.5));

  const J1 = (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32.0);
  const J2 = (21 * Math.pow(e1, 2) / 16 - 55 * Math.pow(e1, 4) / 32.0);
  const J3 = (151 * Math.pow(e1, 3) / 96.0);
  const J4 = (1097 * Math.pow(e1, 4) / 512.0);

  const fp = mu + J1 * Math.sin(2 * mu) + J2 * Math.sin(4 * mu) + J3 * Math.sin(6 * mu) + J4 * Math.sin(8 * mu);

  const e2 = Math.pow((e * a / b), 2);
  const C1 = Math.pow(e2 * Math.pow(Math.cos(fp), 2));
  const T1 = Math.pow(Math.tan(fp), 2);
  const R1 = a * (1 - Math.pow(e, 2)) / Math.pow((1 - Math.pow(e, 2) * Math.pow(Math.sin(fp), 2)), 1.5);
  const N1 = a / Math.pow((1 - Math.pow(e, 2) * Math.pow(Math.sin(fp), 2)), 0.5);

  const D = x / (N1 * k0);

  let lat = fp - (N1 * Math.tan(fp) / R1) *
    (Math.pow(D, 2) / 2 - (5 + 3 * T1 + 10 * C1 - 4 * Math.pow(C1, 2) - 9 * e2) * Math.pow(D, 4) / 24
      + (61 + 90 * T1 + 298 * C1 + 45 * Math.pow(T1, 2) - 252 * e2 - 3 * Math.pow(C1, 2)) * Math.pow(D, 6) / 720);

  let lon = lon0 + (D - (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6
    + (5 - 2 * C1 + 28 * T1 - 3 * Math.pow(C1, 2) + 8 * e2 + 24 * Math.pow(T1, 2)) * Math.pow(D, 5) / 120) / Math.cos(fp);

  lat = lat * 180 / Math.PI;
  lon = lon * 180 / Math.PI;

  return [lat, lon];
}

// WGS84 轉 TWD97 函式 (可直接使用)
function convertWGS84ToTWD97(lng, lat) {
  // 參數說明：
  // lng: 經度 (度)
  // lat: 緯度 (度)

  const a = 6378137.0;         // WGS84 長半軸
  const b = 6356752.314245;    // WGS84 短半軸
  const lng0 = 121 * Math.PI / 180;   // 中央經線 121度轉為弧度 (TWD97 TM2 中央子午線)
  const k0 = 0.9999;           // 比例尺因子
  const dx = 250000;           // 偏移量 (False Easting)
  
  const e = Math.sqrt(1 - (b*b)/(a*a));  // 偏心率

  const latRad = lat * Math.PI / 180;
  const lngRad = lng * Math.PI / 180;

  const n = (a - b) / (a + b);
  const nu = a / Math.sqrt(1 - Math.pow(e * Math.sin(latRad), 2));
  const p = lngRad - lng0;

  const A = a * (1 - n + (5/4)*Math.pow(n, 2) - (5/4)*Math.pow(n, 3));
  const B = (3 * a * n / 2) * (1 - n + (7/8)*Math.pow(n, 2) - (55/64)*Math.pow(n, 3));
  const C = (15 * a * Math.pow(n, 2) / 16) * (1 - n + (3/4)*Math.pow(n, 2));
  const D = (35 * a * Math.pow(n, 3) / 48) * (1 - (11/16)*n);
  const E = (315 * a * Math.pow(n, 4) / 51);

  const S = A*latRad - B*Math.sin(2*latRad) + C*Math.sin(4*latRad) - D*Math.sin(6*latRad) + E*Math.sin(8*latRad);

  const K1 = S * k0;
  const K2 = k0 * nu * Math.sin(2*latRad) / 4;
  const K3 = (k0 * nu * Math.sin(latRad) * Math.pow(Math.cos(latRad), 3) / 24) *
    (5 - Math.pow(Math.tan(latRad), 2) + 9 * Math.pow(e, 2) * Math.pow(Math.cos(latRad), 2) + 4 * Math.pow(e, 4) * Math.pow(Math.cos(latRad), 4));

  const y = K1 + K2 * Math.pow(p, 2) + K3 * Math.pow(p, 4);

  const K4 = k0 * nu * Math.cos(latRad);
  const K5 = (k0 * nu * Math.pow(Math.cos(latRad), 3) / 6) * (1 - Math.pow(Math.tan(latRad), 2) + Math.pow(e, 2) * Math.pow(Math.cos(latRad), 2));

  const x = dx + K4 * p + K5 * Math.pow(p, 3);

  return [x, y];  // 回傳 [X, Y] 投影座標 (TWD97)
}


// 共用函式：建立 marker 並附帶刪除按鈕
function createMarkerWithDelete(lat, lon, label) {
  const marker = L.marker([lat, lon]).addTo(map);

  // popup HTML：訊息和刪除按鈕平行排列
  const popupContent = `
    <div style="display: flex; align-items: center; gap: 8px;">
      <span>${label}</span>
      <button class="deleteMarkerBtn" style="padding:2px 6px; font-size:12px; cursor:pointer;">
        刪除
      </button>
    </div>
  `;

  marker.bindPopup(popupContent);

  // 等 popup 打開後才掛刪除事件
  marker.on("popupopen", function() {
    const btn = marker.getPopup().getElement().querySelector(".deleteMarkerBtn");
    if (btn) {
      btn.addEventListener("click", function() {
        map.removeLayer(marker); // 移除 marker
      });
    }
  });

  marker.openPopup();
  return marker;
}