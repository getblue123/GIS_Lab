
const panel = document.getElementById('sidePanel');
const handle = document.getElementById('sidePanelHandle');

function updateHandleArrow(isOpen) {
  handle.textContent = isOpen ? '‹' : '›';
}

handle.addEventListener('click', () => {
  const isOpen = panel.classList.toggle('open');
  updateHandleArrow(isOpen);
});

updateHandleArrow(false);


// 潛勢功能  子圖層
function toggleSubPanel(header) {
  const subPanel = header.nextElementSibling;
  const btn = header.querySelector('.toggle-btn');

  if (subPanel.classList.contains('show')) {
    subPanel.classList.remove('show');
    btn.textContent = '+';
  } else {
    subPanel.classList.add('show');
    btn.textContent = '−';
  }
}

//
// --- 子圖層 颱風 ---
//
// 模擬颱風路徑資料（以莫拉克為例）
var typhoonPathData = [
  [23.5, 119.0],
  [23.8, 120.0],
  [24.0, 121.0],
  [23.5, 121.5],
  [23.0, 121.7],
  [22.5, 121.8]
];

// 侵襲機率資料 (簡單圓形範例)
var typhoonProbabilityData = [
  {lat:23.5, lng:121.0, radius:50000}, // 半徑單位: 公尺
  {lat:23.8, lng:121.2, radius:40000},
  {lat:23.2, lng:121.4, radius:30000}
];

// 圖層變數
var typhoonPathLayer = null;
var typhoonProbabilityLayer = null;

// Toggle sub-panel
function toggleSubPanel(header) {
  var panel = header.nextElementSibling;
  panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
  header.querySelector('.toggle-btn').textContent = panel.style.display === 'block' ? '-' : '+';
}

// Toggle 圖層
function toggleLayer(layerName) {
  if(layerName === 'typhoonPath') {
    if(typhoonPathLayer) {
      map.removeLayer(typhoonPathLayer);
      typhoonPathLayer = null;
    } else {
      typhoonPathLayer = L.polyline(typhoonPathData, {color:'red', weight:3}).addTo(map);
    }
  }
  if(layerName === 'typhoonProbability') {
    if(typhoonProbabilityLayer) {
      typhoonProbabilityLayer.forEach(c=>map.removeLayer(c));
      typhoonProbabilityLayer = null;
    } else {
      typhoonProbabilityLayer = typhoonProbabilityData.map(p=>{
        return L.circle([p.lat, p.lng], {radius:p.radius, color:'orange', fillOpacity:0.3}).addTo(map);
      });
    }
  }
}
