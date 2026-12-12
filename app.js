const filter = document.querySelector("#filter");
const regionButtons = document.querySelector("#region-buttons");
const message = document.querySelector("#message");
const results = document.querySelector("#results");
const resultsTitle = document.querySelector("#results-title");
const placeCount = document.querySelector("#place-count");
const placeList = document.querySelector("#place-list");
const emptyState = document.querySelector("#empty-state");
const placeTemplate = document.querySelector("#place-template");

function createPlaceCard(place) {
  const card = placeTemplate.content.cloneNode(true);
  card.querySelector(".place-kind").textContent = place.kind;
  card.querySelector(".place-name").textContent = place.name;
  card.querySelector(".place-description").textContent = place.desc;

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

    function showRegion(selectedRegion) {
      for (const button of regionButtons.children) {
        button.setAttribute("aria-pressed", String(button.value === selectedRegion));
      }

      const regionalPlaces = places.filter((place) => place.region === selectedRegion);
      resultsTitle.textContent = selectedRegion;
      placeCount.textContent = `${regionalPlaces.length}곳`;
      placeList.replaceChildren(...regionalPlaces.map(createPlaceCard));
      emptyState.hidden = regionalPlaces.length > 0;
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
    message.hidden = true;
    filter.hidden = false;
    results.hidden = false;
  } catch {
    message.textContent = "여행지 데이터를 불러오지 못했어요. 미리 보기 주소에서 다시 열어 주세요.";
  }
}

loadPlaces();
