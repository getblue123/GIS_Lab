  // 綁定本地檔案上傳事件
  /*document.getElementById('fileInput').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) return alert('請選擇 .geojson 或 .json 檔案');

    const reader = new FileReader();
    reader.onload = function (evt) {
      try {
        const geojson = JSON.parse(evt.target.result);
        console.log('讀取成功:', geojson);

        // 移除前一個圖層
        if (currentLayer) {
          map.removeLayer(currentLayer);
        }
		
        // 加入新圖層
        currentLayer = L.geoJSON(geojson, {
          onEachFeature: function (feature, layer) {
            const props = feature.properties || {};
            const content = Object.keys(props).map(k => `${k}: ${props[k]}`).join('<br>');
            layer.bindPopup(content || '無屬性資料');
          }
        }).addTo(map);

        // 自動縮放至圖層範圍（若可用）
        if (currentLayer.getBounds && currentLayer.getBounds().isValid()) {
          map.fitBounds(currentLayer.getBounds());
        }

      } catch (err) {
        alert('JSON 格式錯誤，請確認檔案內容是否為合法 GeoJSON');
        console.error(err);
      }
    };

    reader.readAsText(file);
  });
*/