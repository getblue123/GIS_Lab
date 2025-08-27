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
        .setContent(`📍 ${lat.toFixed(5)}, ${lng.toFixed(5)}`)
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