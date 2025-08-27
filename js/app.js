document.addEventListener('DOMContentLoaded', function () {
  console.log('地圖初始化中...');
// 初始化地圖
  
// 完整地圖
  window.map = L.map('map').setView([23.5, 121], 7);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

// OSM、衛星圖、地形圖、WMS
  const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png');
  const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
  const terrainLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/' +
    'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles © Esri — Source: USGS, Esri, others'
  });
  const nlscWMS = L.tileLayer.wms('https://wms.nlsc.gov.tw/wms', {
    layers: 'EMAP',
    format: 'image/jpeg',
    transparent: false,
    attribution: '© 國土測繪中心',
    version: '1.1.1',
    crs: L.CRS.EPSG4326
  });
  
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
  }).addTo(map);

  let currentLayer = null;

//  
// 地圖設定功能
//
let countyLayer = null;
	
// 面板切換
const settingsPanel = document.getElementById('settingsPanel');
const searchContent = document.getElementById('searchContent');
const searchAddressContent = document.getElementById('searchAddressContent');
const searchLandmarkContent = document.getElementById('searchLandmarkContent');
const settingsContent = document.getElementById('settingsContent');

let lastOpened = '';          // 'search' or 'settings'
let lastSearchSubOpened = ''; // 'address' or 'landmark'

// 切換主面板
function togglePanel(type) {
  if (lastOpened === type && settingsPanel.style.display === 'block') {
    // 如果重複點擊相同面板，則收起
    settingsPanel.style.display = 'none';
    lastOpened = '';
  } else {
    settingsPanel.style.display = 'block';
    searchContent.style.display = (type === 'search') ? 'block' : 'none';
    settingsContent.style.display = (type === 'settings') ? 'block' : 'none';
    lastOpened = type;

    // 若是 search 面板，預設關閉子功能
    if (type === 'search') {
      searchAddressContent.style.display = 'none';
      searchLandmarkContent.style.display = 'none';
      lastSearchSubOpened = '';
    }
  }
}

// 點擊主功能切換
document.getElementById('searchBtn').onclick = () => togglePanel('search');
// 點擊子功能：地址搜尋
document.getElementById('searchAddressBtn').addEventListener('click', () => {
  if (lastSearchSubOpened === 'address') {
    searchAddressContent.style.display = 'none';
    lastSearchSubOpened = '';
  } else {
    searchAddressContent.style.display = 'block';
    searchLandmarkContent.style.display = 'none';
    lastSearchSubOpened = 'address';
  }
});

// 點擊子功能：地標搜尋
document.getElementById('searchLandmarkBtn').addEventListener('click', () => {
  if (lastSearchSubOpened === 'landmark') {
    searchLandmarkContent.style.display = 'none';
    lastSearchSubOpened = '';
  } else {
    searchLandmarkContent.style.display = 'block';
    searchAddressContent.style.display = 'none';
    lastSearchSubOpened = 'landmark';
  }
});

document.getElementById('settingsBtn').onclick = () => togglePanel('settings');
// 勾選顯示縣市圖層
    document.getElementById('toggleCounties')
      .addEventListener('change', function (e) {
        if (e.target.checked) {
          fetch('data/twCounty2010.topo.json')
            .then(res => res.json())
			.then(topoData => {
			  // 轉換 TopoJSON → GeoJSON
			  const geojson = topojson.feature(topoData, topoData.objects.layer1);
			  geojson.features = geojson.features.filter(f => f.geometry !== null); // 過濾 type: null 的資料	
			  
			  // 移除舊圖層
			  if (countyLayer) map.removeLayer(countyLayer);
			  countyLayer = L.geoJSON(geojson, {
			    style: { color: "#ffaa00", weight: 2, fillOpacity: 0.05 },
			    onEachFeature: (feature, layer) => {
			      const name = feature.properties.COUNTYNAME || feature.properties.name || '';
			      layer.bindPopup(`縣市：${name}`);
			    }
			  }).addTo(map);
			})
        } else {
          if (countyLayer) {
            map.removeLayer(countyLayer);
            countyLayer = null;
          }
        }
      });
	
// 勾選地方政府圖層
	const villageLayer = L.tileLayer.wms('https://wms.nlsc.gov.tw/wms', {
		layers: 'TOWN',
		format: 'image/png',
		transparent: true,
		attribution: '© 國土測繪中心',
		version: '1.1.1'
	});

	document.getElementById('toggleVillage')
	.addEventListener('change', function (e) {
		if (e.target.checked) {
		villageLayer.addTo(map);
		} else {
		map.removeLayer(villageLayer);
		}
	});

//  勾選避難收容所圖層
  const emojiIcon = L.divIcon({ className: 'emoji-icon', html: '⛺', iconSize: [24,24], iconAnchor:[12,12] });
  let safeHouseLayer; // 用來儲存收容所圖層
  document.getElementById('SafeHouse').addEventListener('change', function(e){
    if(e.target.checked){
      // 勾選 → 載入並顯示收容所
      shp("data/shapefile.zip").then(function(geojson){
        safeHouseLayer = L.geoJSON(geojson, {
          pointToLayer: (feature, latlng) => L.marker(latlng, {icon: emojiIcon})
        }).addTo(map);
        map.fitBounds(safeHouseLayer.getBounds());
      });
    } else {
      // 取消勾選 → 移除圖層
      if(safeHouseLayer) map.removeLayer(safeHouseLayer);
    }
  });
	
// 切換底圖邏輯
	let currentBaseLayer = osmLayer;  // 預設底圖
	document.getElementById('basemapSelect').addEventListener('change', function (e) {
		const selected = e.target.value;
		// 只移除目前底圖
		if (map.hasLayer(currentBaseLayer)) {
			map.removeLayer(currentBaseLayer);
		}
		// 加入新的底圖
		if (selected === 'satellite') {
			currentBaseLayer = satelliteLayer;
		} else if (selected === 'terrain') {
			currentBaseLayer = terrainLayer;
		} else if (selected === 'tmap') {
			currentBaseLayer = nlscWMS;
		} else {
			currentBaseLayer = osmLayer;
		}
		currentBaseLayer.addTo(map);
	});
});

//
// 搜尋功能 
//
let marker = null;         // 儲存地址搜尋的 marker
let landmarkMarker = null;   // 儲存座標搜尋的 marker
// ---地理搜尋定位---
// 1.下拉式選單 (縣市/鄉鎮/村里)
document.addEventListener('DOMContentLoaded', function () {
  const citySelect = document.getElementById('citySelect');
  const townSelect = document.getElementById('townSelect');
  const villageSelect = document.getElementById('villageSelect'); 
// 取得縣市資料
  fetch('https://api.nlsc.gov.tw/other/ListCounty')
    .then(res => res.text())
    .then(str => {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(str, "application/xml");
      const counties = xmlDoc.querySelectorAll("countyItem");
      counties.forEach(item => {
        const code = item.querySelector("countycode")?.textContent;
        const name = item.querySelector("countyname")?.textContent;
        if (code && name) {
          const option = document.createElement('option');
          option.value = code;
          option.textContent = name;
          citySelect.appendChild(option);
        }
      });
    })
    .catch(err => console.error('XML 解析錯誤：', err));
// 縣市改變後，載入鄉鎮
  citySelect.addEventListener('change', () => {
	const cityCode = citySelect.value;
	// 清空鄉鎮與村里選單
    townSelect.innerHTML = '<option value="">請選擇鄉鎮</option>';
    townSelect.disabled = true;
    villageSelect.innerHTML = '<option value="">請選擇村里</option>';
    villageSelect.disabled = true;
    if (!cityCode) return;
    fetch(`https://api.nlsc.gov.tw/other/ListTown1/${cityCode}`)
      .then(res => res.text())
      .then(str => {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(str, 'application/xml');
        const towns = xmlDoc.querySelectorAll('townItem');
        towns.forEach(item => {
          const code = item.querySelector('towncode01')?.textContent;
          const name = item.querySelector('townname')?.textContent;
          if (code && name) {
            const opt = document.createElement('option');
            opt.value = code;
            opt.textContent = name;
            townSelect.appendChild(opt);
          }
        });
        townSelect.disabled = false;
      });
  });
// 選鄉鎮後載入村里
  townSelect.addEventListener('change', () => {
	const cityCode = citySelect.value;
	const townCode = townSelect.value
    villageSelect.innerHTML = '<option value="">請選擇村里</option>';
    villageSelect.disabled = true;
    if (!cityCode || !townCode) return;
    fetch(`https://api.nlsc.gov.tw/other/ListVillage/${cityCode}/${townCode}`)
      .then(res => res.text())
      .then(str => {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(str, 'application/xml');
        const villages = xmlDoc.querySelectorAll('village');
        villages.forEach(item => {
          const code = item.querySelector('villageId')?.textContent;
          const name = item.querySelector('villageName')?.textContent;
          if (code && name) {
            const opt = document.createElement('option');
            opt.value = code;
            opt.textContent = name;
            villageSelect.appendChild(opt);
          }
        });
        villageSelect.disabled = false;
      });
  });

// 2.按下搜尋按鈕，組合完整地址並進行地理編碼
  document.getElementById('searchAddrBtn').addEventListener('click', () => {
    const cityText = citySelect.options[citySelect.selectedIndex]?.text;
    const townText = townSelect.options[townSelect.selectedIndex]?.text;
    const villageText = villageSelect.options[villageSelect.selectedIndex]?.text;
    const detailAddress = document.getElementById('detailAddress').value.trim();
  
    if (!cityText || !townText || !villageText || !detailAddress) {
      alert('請完整選擇地址並輸入詳細地址');
      return;
    }
	
    const fullAddress = `${cityText}${townText}${villageText}${detailAddress}`;
	
// 使用 Nominatim 或其他地理編碼 API，例如 Mapbox
fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}`)
  .then(res => res.json())
  .then(data => {
    if (data.length === 0) {
      alert('找不到此地址');
      return;
    }

    const { lat, lon } = data[0];
    map.setView([lat, lon], 18);
    // 刪除舊 marker
    if (marker) map.removeLayer(marker);

    // 建立新的 marker
    marker = createMarkerWithDelete(lat, lon, fullAddress);
  })
  .catch(err => {
    console.error('定位錯誤：', err);
    alert('定位發生錯誤');
  });

// 清除地標 marker
if (landmarkMarker) {
  map.removeLayer(landmarkMarker);
  landmarkMarker = null;
}
  });
});

// ---座標定位---
document.getElementById('searchLandBtn').addEventListener('click', function () {
  const type = document.getElementById('coordType').value;
  const x = parseFloat(document.getElementById('coordX').value);
  const y = parseFloat(document.getElementById('coordY').value);

  if (isNaN(x) || isNaN(y)) {
    alert('請輸入正確座標');
    return;
  }

  let latlng;

  if (type === 'wgs84') {
    latlng = [y, x]; // Leaflet 預設格式為 [lat, lng]
  } else if (type === 'twd97') {
    latlng = convertTWD97ToWGS84(x, y); // TWD97 轉 WGS84
  }

  if (!latlng) {
    alert('轉換座標失敗');
    return;
  }

// 清除地址搜尋的 marker
  if (marker) {
    map.removeLayer(marker);
    marker = null;
  }

// 清除舊的 landmark marker
  if (landmarkMarker) {
    map.removeLayer(landmarkMarker);
    landmarkMarker = null;
  }

// 新增座標搜尋的 marker
  landmarkMarker = L.marker(latlng).addTo(map)
    .bindPopup(`座標位置<br/>Lat: ${latlng[0]}<br/>Lng: ${latlng[1]}`)
    .openPopup();

  map.setView(latlng, 17);
});


// --- 2D 轉 3D --- 
// === 初始化 Cesium (3D 視圖) ===
// 使用新版本 API，透過 terrain 屬性載入世界地形
Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIxZjk5NDUwYy1iODBiLTRjZWEtYWVlNC1iNDRlMjZhYjM4ZGQiLCJpZCI6MzMyODk3LCJpYXQiOjE3NTU1MDM5Nzh9.GnVLGaiDv4WoVLY7Y14TMcQGBTJttyK3up1LOvYCzlQ";

const viewer = new Cesium.Viewer('map3d', {
      animation: false,
      timeline: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      baseLayerPicker: true,
      navigationHelpButton: false,
      infoBox: false,
      selectionIndicator: false,
      shouldAnimate: false,
      scene3DOnly: true
    });

    // 啟用全球地形（若無需地形可註解以下）
    Cesium.createWorldTerrainAsync().then(tp => {
      viewer.terrainProvider = tp;
    }).catch(()=>{});

// === Leaflet zoom ↔ Cesium 高度換算工具函式 ===
function zoomToHeight(zoom) {
  // 粗略公式：將 Leaflet 縮放層級轉成 Cesium 相機高度 (公尺)
  return 591657550 / Math.pow(2, zoom); 
}
function heightToZoom(height) {
  // 反向公式：將相機高度換算回 Leaflet 縮放層級
  return Math.round(Math.log2(591657550 / height));
}

// === 切換到 2D (Leaflet) ===
function switchTo2D() {
  document.getElementById('map').style.display = 'block';
  document.getElementById('map3d').style.display = 'none';
  document.getElementById('btn2d').classList.add('active');
  document.getElementById('btn3d').classList.remove('active');
  
  document.getElementById('topRightPanel').style.display = 'block';
  // 從 Cesium 相機 → Leaflet 視圖同步
  const pos = viewer.camera.positionCartographic;
  const lat = Cesium.Math.toDegrees(pos.latitude);
  const lon = Cesium.Math.toDegrees(pos.longitude);
  const zoom = heightToZoom(pos.height);
  map.setView([lat, lon], zoom);
}

// === 切換到 3D (Cesium) ===
function switchTo3D() {
  document.getElementById('map').style.display = 'none';
  document.getElementById('map3d').style.display = 'block';
  document.getElementById('btn3d').classList.add('active');
  document.getElementById('btn2d').classList.remove('active');

  document.getElementById('topRightPanel').style.display = 'none';
  // 從 Leaflet 中心 → Cesium 相機同步
  const center = map.getCenter();
  const zoom = map.getZoom();
  const height = zoomToHeight(zoom);
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(center.lng, center.lat, height)
  });
}

// === 綁定按鈕事件 ===
document.getElementById('btn2d').addEventListener('click', switchTo2D);
document.getElementById('btn3d').addEventListener('click', switchTo3D);