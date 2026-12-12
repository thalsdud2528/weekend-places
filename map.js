function createTravelMap(element, message, resetButton, onSelect) {
  const leaflet = window.L;
  if (!leaflet) {
    element.hidden = true;
    message.textContent = "지도를 불러오지 못했어요. 카드에서 여행지 위치를 열 수 있어요.";
    message.hidden = false;
    return null;
  }

  const map = leaflet.map(element, { scrollWheelZoom: false, zoomControl: false })
    .setView([36.25, 127.85], 7);
  leaflet.control.zoom({ zoomInTitle: "지도 확대", zoomOutTitle: "지도 축소" }).addTo(map);

  const tiles = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
  tiles.on("loading", () => { message.hidden = true; });
  tiles.on("tileerror", () => {
    message.textContent = "지도 배경 일부를 불러오지 못했어요.";
    message.hidden = false;
  });

  const layer = leaflet.layerGroup().addTo(map);
  const markers = new Map();
  let region;
  let selectedMarker;

  function selectPlace(index) {
    selectedMarker?.getElement()?.classList.remove("is-selected");
    selectedMarker?.setZIndexOffset(0);
    selectedMarker = markers.get(index);
    onSelect(index);

    if (selectedMarker) {
      selectedMarker.getElement().classList.add("is-selected");
      selectedMarker.setZIndexOffset(1000);
      map.panInside(selectedMarker.getLatLng(), { padding: [48, 48], animate: false });
      selectedMarker.openPopup();
    } else {
      map.closePopup();
    }
  }

  function fitRegion() {
    selectPlace(null);
    if (markers.size) {
      const positions = Array.from(markers.values(), (marker) => marker.getLatLng());
      map.fitBounds(positions, { padding: [44, 44], maxZoom: 15, animate: false });
    } else if (region === "제주") {
      map.setView([33.38, 126.55], 10, { animate: false });
    } else {
      map.setView([36.25, 127.85], 7, { animate: false });
    }
  }

  function showRegion(nextRegion, entries) {
    region = nextRegion;
    layer.clearLayers();
    markers.clear();

    for (const { place, index, location } of entries) {
      if (!location) continue;

      const label = `${index + 1}번 ${place.name}`;
      const popup = document.createElement("strong");
      popup.textContent = place.name;
      const marker = leaflet.marker(location, {
        title: label,
        icon: leaflet.divIcon({
          className: "map-marker",
          html: String(index + 1),
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -16],
        }),
      }).bindPopup(popup).addTo(layer);

      marker.on("click", () => selectPlace(index));
      const markerElement = marker.getElement();
      markerElement.setAttribute("aria-label", label);
      markerElement.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectPlace(index);
        }
      });
      markers.set(index, marker);
    }

    resetButton.hidden = markers.size === 0;
    fitRegion();
    if (!map.hasLayer(tiles)) tiles.addTo(map);
  }

  resetButton.addEventListener("click", fitRegion);
  return { showRegion, selectPlace };
}
