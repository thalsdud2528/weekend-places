const filter = document.querySelector("#filter");
const regionButtons = document.querySelector("#region-buttons");
const message = document.querySelector("#message");
const results = document.querySelector("#results");
const resultsTitle = document.querySelector("#results-title");
const placeCount = document.querySelector("#place-count");
const placeList = document.querySelector("#place-list");
const emptyState = document.querySelector("#empty-state");
const placeTemplate = document.querySelector("#place-template");
const mapPanel = document.querySelector("#map-panel");

function createPlaceCard({ place, index, location }, travelMap) {
  const card = placeTemplate.content.cloneNode(true);
  card.querySelector(".place-kind").textContent = place.kind;
  card.querySelector(".place-name").textContent = place.name;
  card.querySelector(".place-description").textContent = place.desc;

  const number = card.querySelector(".place-number");
  const locationLink = card.querySelector(".place-location");
  if (location) {
    const { lat, lng } = location;
    number.textContent = index + 1;
    locationLink.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
    locationLink.setAttribute("aria-label", `${place.name} 지도에서 보기`);

    if (travelMap) {
      locationLink.removeAttribute("target");
      locationLink.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        travelMap.selectPlace(index);
        mapPanel.scrollIntoView({ block: "nearest" });
      });
    }
  } else {
    number.remove();
    locationLink.remove();
  }

  const source = card.querySelector(".place-source");
  if (/^https?:\/\//i.test(place.source)) {
    source.href = place.source;
    source.setAttribute("aria-label", `${place.name} 출처 보기 (새 탭)`);
  } else {
    source.remove();
  }

  return card;
}

async function loadPlaces() {
  try {
    const response = await fetch("./data/places.json");
    if (!response.ok) {
      throw new Error(`여행지 데이터 요청 실패 (${response.status})`);
    }

    const { regions, places } = await response.json();
    if (regions.length === 0) {
      message.textContent = "아직 등록된 지역이 없어요.";
      return;
    }

    message.hidden = true;
    filter.hidden = false;
    results.hidden = false;

    const travelMap = createTravelMap(
      document.querySelector("#place-map"),
      document.querySelector("#map-message"),
      document.querySelector("#map-reset"),
      (selectedIndex) => {
        Array.from(placeList.children).forEach((card, index) => {
          card.classList.toggle("is-selected", index === selectedIndex);
        });
      },
    );

    function showRegion(selectedRegion) {
      for (const button of regionButtons.children) {
        button.setAttribute("aria-pressed", String(button.value === selectedRegion));
      }

      const regionalPlaces = places.filter((place) => place.region === selectedRegion);
      const entries = regionalPlaces.map((place, index) => {
        const { lat, lng } = place.location ?? {};
        const location = Number.isFinite(lat) && Math.abs(lat) <= 90 &&
          Number.isFinite(lng) && Math.abs(lng) <= 180 ? { lat, lng } : null;
        return { place, index, location };
      });
      resultsTitle.textContent = selectedRegion;
      placeCount.textContent = `${regionalPlaces.length}곳`;
      placeList.replaceChildren(...entries.map((entry) => createPlaceCard(entry, travelMap)));
      emptyState.hidden = regionalPlaces.length > 0;
      travelMap?.showRegion(selectedRegion, entries);
    }

    for (const region of regions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "region-button";
      button.value = region;
      button.textContent = region;
      button.addEventListener("click", () => showRegion(region));
      regionButtons.append(button);
    }

    showRegion(regions[0]);
  } catch {
    message.hidden = false;
    filter.hidden = true;
    results.hidden = true;
    message.textContent = "여행지 데이터를 불러오지 못했어요. 미리 보기 주소에서 다시 열어 주세요.";
  }
}

loadPlaces();

const gameFrame = document.querySelector("#sunrise-game");
window.addEventListener("message", (event) => {
  if (event.origin !== window.location.origin || event.source !== gameFrame.contentWindow) return;

  const height = event.data?.gameHeight;
  if (Number.isFinite(height) && height > 0) gameFrame.style.height = `${Math.ceil(height)}px`;
});
