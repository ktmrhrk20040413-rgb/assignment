const width = 800;
const height = 600;

let currentMode = "bath-ranking";

// ソート済みの全都道府県データを保持しておくためのグローバル変数
let globalSortedData = {
    "bath-ranking": [],
    "area-ranking": [],
    "pop-ranking": []
};

const svg = d3
    .select("#map-container")
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`);

const publicbath = {
    "北海道": 1208, "青森県": 470, "岩手県": 275, "宮城県": 380, "秋田県": 296,
    "山形県": 228, "福島県": 458, "茨城県": 476, "栃木県": 471, "群馬県": 409,
    "埼玉県": 600, "千葉県": 827, "東京都": 1891, "神奈川県": 1003, "新潟県": 604,
    "富山県": 245, "石川県": 341, "福井県": 162, "山梨県": 331, "長野県": 1176,
    "岐阜県": 508, "静岡県": 1249, "愛知県": 641, "三重県": 303, "滋賀県": 302,
    "京都府": 441, "大阪府": 808, "兵庫県": 985, "奈良県": 185, "和歌山県": 269,
    "鳥取県": 146, "島根県": 165, "岡山県": 298, "広島県": 408, "山口県": 321,
    "徳島県": 177, "香川県": 207, "愛媛県": 426, "高知県": 141, "福岡県": 696,
    "佐賀県": 261, "長崎県": 377, "熊本県": 697, "大分県": 567, "宮崎県": 225,
    "鹿児島県": 700, "沖縄県": 314
};

const prefectureStats = {
    "北海道": { area: 83424, pop: 5092000 }, "青森県": { area: 9646, pop: 1192000 },
    "岩手県": { area: 15275, pop: 1169000 }, "宮城県": { area: 7282, pop: 2269000 },
    "秋田県": { area: 11638, pop: 916000 }, "山形県": { area: 9323, pop: 1044000 },
    "福島県": { area: 13784, pop: 1792000 }, "茨城県": { area: 6098, pop: 2824000 },
    "栃木県": { area: 6408, pop: 1910000 }, "群馬県": { area: 6362, pop: 1901000 },
    "埼玉県": { area: 3798, pop: 7337000 }, "千葉県": { area: 5158, pop: 6275000 },
    "東京都": { area: 2194, pop: 14143000 }, "神奈川県": { area: 2416, pop: 9230000 },
    "新潟県": { area: 12584, pop: 2151000 }, "富山県": { area: 4248, pop: 1003000 },
    "石川県": { area: 4186, pop: 1113000 }, "福井県": { area: 4191, pop: 750000 },
    "山梨県": { area: 4465, pop: 800000 }, "長野県": { area: 13562, pop: 2014000 },
    "岐阜県": { area: 10621, pop: 1944000 }, "静岡県": { area: 7777, pop: 3544000 },
    "愛知県": { area: 5173, pop: 7465000 }, "三重県": { area: 5777, pop: 1729000 },
    "滋賀県": { area: 4017, pop: 1408000 }, "京都府": { area: 4612, pop: 2544000 },
    "大阪府": { area: 1905, pop: 8784000 }, "兵庫県": { area: 8401, pop: 5397000 },
    "奈良県": { area: 3691, pop: 1302000 }, "和歌山県": { area: 4725, pop: 896000 },
    "鳥取県": { area: 3507, pop: 541000 }, "島根県": { area: 6708, pop: 651000 },
    "岡山県": { area: 7114, pop: 1856000 }, "広島県": { area: 8479, pop: 2760000 },
    "山口県": { area: 6112, pop: 1314000 }, "徳島県": { area: 4147, pop: 704000 },
    "香川県": { area: 1877, pop: 934000 }, "愛媛県": { area: 5676, pop: 1306000 },
    "高知県": { area: 7103, pop: 672000 }, "福岡県": { area: 4987, pop: 5116000 },
    "佐賀県": { area: 2441, pop: 800000 }, "長崎県": { area: 4131, pop: 1284000 },
    "熊本県": { area: 7409, pop: 1718000 }, "大分県": { area: 6341, pop: 1103000 },
    "宮崎県": { area: 7735, pop: 1054000 }, "鹿児島県": { area: 9187, pop: 1562000 },
    "沖縄県": { area: 2282, pop: 1468000 }
};

const colorScale = d3.scaleSequential(d3.interpolateBlues).domain([65, 0]);

const tooltip = d3.select("#tooltip");
const calculatedValues = {};
const modeMinMax = {
    "bath-ranking": { min: "", max: "" },
    "area-ranking": { min: "", max: "" },
    "pop-ranking": { min: "", max: "" }
};

function reverseGeometry(geometry) {
    if (!geometry) return null;
    if (geometry.type === "Polygon") {
        return { type: "Polygon", coordinates: geometry.coordinates.map(function (ring) { return [...ring].reverse(); }) };
    }
    if (geometry.type === "MultiPolygon") {
        return { type: "MultiPolygon", coordinates: geometry.coordinates.map(function (polygon) { return polygon.map(function (ring) { return [...ring].reverse(); }); }) };
    }
    return geometry;
}

function renderList(element, data) {
    if (!element) return;
    element.innerHTML = "";
    data.forEach(function (item) {
        const listItem = document.createElement("li");
        listItem.innerHTML = `
            <span class="ranking-prefecture">${item.name}</span>
            <span class="ranking-value">${item.displayText}</span>
        `;
        element.appendChild(listItem);
    });
}

function renderPanelList() {
    const allRankingList = document.querySelector("#all-ranking-list");
    const panelTitle = document.querySelector("#panel-title");
    if (!allRankingList) return;

    allRankingList.innerHTML = "";

    if (currentMode === "bath-ranking") panelTitle.innerText = "公衆浴場数 全順位";
    else if (currentMode === "area-ranking") panelTitle.innerText = "1000㎢毎 全順位";
    else if (currentMode === "pop-ranking") panelTitle.innerText = "10万人毎 全順位";

    const currentData = globalSortedData[currentMode];
    currentData.forEach(function (item, index) {
        const li = document.createElement("li");
        li.innerHTML = `
            <span class="rank-number">${index + 1}.</span>
            <span class="rank-pref">${item.name}</span>
            <span class="rank-val">${item.displayText}</span>
        `;
        allRankingList.appendChild(li);
    });
}

function drawLegend() {
    svg.select(".legend-group").remove();
    const legend = svg.append("g").attr("class", "legend-group").attr("transform", "translate(30, 40)");
    const legendWidth = 150;
    const legendHeight = 15;

    legend.append("rect")
        .attr("x", -10).attr("y", -25).attr("width", legendWidth + 20).attr("height", legendHeight + 45)
        .attr("fill", "rgba(255, 255, 255, 0.85)").attr("rx", 4).attr("stroke", "#ccc").attr("stroke-width", "0.5px");

    legend.append("text").attr("x", 0).attr("y", -10).style("font-size", "11px").style("font-weight", "bold").style("fill", "#333").text("色の目安（順位グラフ）");

    const numStops = 20;
    const uniqueId = "legend-gradient";
    svg.select(`#${uniqueId}`).remove();
    const defs = svg.append("defs");
    const linearGradient = defs.append("linearGradient").attr("id", uniqueId).attr("x1", "0%").attr("y1", "0%").attr("x2", "100%").attr("y2", "0%");

    for (let i = 0; i < numStops; i++) {
        const t = i / (numStops - 1);
        const rankValue = 46 - (t * 46);
        linearGradient.append("stop").attr("offset", `${t * 100}%`).attr("stop-color", colorScale(rankValue));
    }

    legend.append("rect").attr("width", legendWidth).attr("height", legendHeight).style("fill", `url(#${uniqueId})`);
    legend.append("text").attr("x", 0).attr("y", legendHeight + 14).style("font-size", "10px").style("fill", "#666").attr("text-anchor", "start").text(modeMinMax[currentMode].min);
    legend.append("text").attr("x", 150).attr("y", legendHeight + 14).style("font-size", "10px").style("fill", "#666").attr("text-anchor", "end").text(modeMinMax[currentMode].max);
}

function updateMapColors() {
    svg.selectAll(".prefecture")
        .transition()
        .duration(500)
        .attr("fill", function (d) {
            const prefectureName = d.properties.N03_001;
            if (calculatedValues[prefectureName] && calculatedValues[prefectureName].ranks) {
                const rankIndex = calculatedValues[prefectureName].ranks[currentMode];
                if (rankIndex !== undefined && rankIndex !== -1) return colorScale(rankIndex);
            }
            return "#cccccc";
        });

    drawLegend();
    renderPanelList();
}

function setupTabControls() {
    document.querySelectorAll(".tab-button").forEach((button) => {
        button.addEventListener("click", () => {
            const target = button.dataset.tab;
            const container = button.closest(".tab-container");

            container.querySelectorAll(".tab-button").forEach((btn) => {
                btn.classList.remove("active");
            });
            button.classList.add("active");

            container.querySelectorAll(".tab-content").forEach((content) => {
                content.classList.remove("active");
            });
            container.querySelector(`.tab-content[data-tab="${target}"]`).classList.add("active");

            currentMode = target;
            updateMapColors();
        });
    });
}

function setupPanelControls() {
    const panel = document.querySelector("#panel-container");

    document.querySelector(".button-panel").addEventListener("click", () => {
        panel.classList.add("active");
    });

    [document.querySelector(".button-close"), panel].forEach((target) => {
        target.addEventListener("click", (e) => {
            if (e.target === panel || e.target.classList.contains("button-close")) {
                panel.classList.remove("active");
            }
        });
    });
}

function initRankings() {
    const bathList = document.querySelector("#bath-ranking-list");
    const areaList = document.querySelector("#area-ranking-list");
    const popList = document.querySelector("#pop-ranking-list");

    const bathData = [];
    const areaData = [];
    const popData = [];

    Object.entries(publicbath).forEach(function ([prefName, count]) {
        try {
            const stats = prefectureStats[prefName];
            if (!stats) throw new Error(`${prefName} の統計データが見つかりません。`);

            calculatedValues[prefName] = {
                values: { "bath-ranking": count, "area-ranking": 0, "pop-ranking": 0 },
                ranks: { "bath-ranking": 46, "area-ranking": 46, "pop-ranking": 46 }
            };

            bathData.push({ name: prefName, rawValue: count, displayText: `${count.toLocaleString()} 軒` });

            if (typeof stats.area === 'number' && stats.area > 0) {
                const valuePerArea = count / (stats.area / 1000);
                calculatedValues[prefName].values["area-ranking"] = valuePerArea;
                areaData.push({ name: prefName, rawValue: valuePerArea, displayText: `${valuePerArea.toFixed(2)} 軒` });
            }

            if (typeof stats.pop === 'number' && stats.pop > 0) {
                const valuePerPop = count / (stats.pop / 100000);
                calculatedValues[prefName].values["pop-ranking"] = valuePerPop;
                popData.push({ name: prefName, rawValue: valuePerPop, displayText: `${valuePerPop.toFixed(2)} 軒` });
            }
        } catch (error) {
            console.error(`ランキング計算エラー: ${error.message}`);
        }
    });

    bathData.sort(function (a, b) { return b.rawValue - a.rawValue; });
    areaData.sort(function (a, b) { return b.rawValue - a.rawValue; });
    popData.sort(function (a, b) { return b.rawValue - a.rawValue; });

    globalSortedData["bath-ranking"] = bathData;
    globalSortedData["area-ranking"] = areaData;
    globalSortedData["pop-ranking"] = popData;

    modeMinMax["bath-ranking"] = { min: bathData[bathData.length - 1].displayText, max: bathData[0].displayText };
    modeMinMax["area-ranking"] = { min: areaData[areaData.length - 1].displayText, max: areaData[0].displayText };
    modeMinMax["pop-ranking"] = { min: popData[popData.length - 1].displayText, max: popData[0].displayText };

    bathData.forEach(function (item, index) { if (calculatedValues[item.name]) calculatedValues[item.name].ranks["bath-ranking"] = index; });
    areaData.forEach(function (item, index) { if (calculatedValues[item.name]) calculatedValues[item.name].ranks["area-ranking"] = index; });
    popData.forEach(function (item, index) { if (calculatedValues[item.name]) calculatedValues[item.name].ranks["pop-ranking"] = index; });

    renderList(bathList, bathData.slice(0, 5));
    renderList(areaList, areaData.slice(0, 5));
    renderList(popList, popData.slice(0, 5));

    setupTabControls();
    setupPanelControls();
    renderPanelList();
}

initRankings();

d3.json("./N03-20260101_prefecture(2).json")
    .then(function (geojson) {
        const features = geojson.features
            .filter(function (feature) { return feature.geometry !== null; })
            .map(function (feature) {
                return { type: "Feature", properties: feature.properties, geometry: reverseGeometry(feature.geometry) };
            });

        const correctedGeojson = { type: "FeatureCollection", features: features };
        const projection = d3.geoMercator().fitExtent([[30, 30], [width - 30, height - 30]], correctedGeojson);
        const path = d3.geoPath().projection(projection);

        svg
            .selectAll(".prefecture")
            .data(features)
            .enter()
            .append("path")
            .attr("class", "prefecture")
            .attr("d", path)
            .attr("fill", "#cccccc")
            .on("mouseover", function (event, d) {
                const prefectureName = d.properties.N03_001;
                const count = publicbath[prefectureName];
                const stats = prefectureStats[prefectureName];
                let label = "公衆浴場数";
                let displayValue = "データなし";

                try {
                    if (count !== undefined) {
                        if (currentMode === "bath-ranking") {
                            label = "公衆浴場数"; displayValue = count.toLocaleString() + " 軒";
                        } else if (currentMode === "area-ranking") {
                            label = "1000㎢あたり";
                            if (stats && stats.area > 0) displayValue = (count / (stats.area / 1000)).toFixed(2) + " 軒";
                            else throw new Error("面積データ不正");
                        } else if (currentMode === "pop-ranking") {
                            label = "人口10万人あたり";
                            if (stats && stats.pop > 0) displayValue = (count / (stats.pop / 100000)).toFixed(2) + " 軒";
                            else throw new Error("人口データ不正");
                        }
                    }
                } catch (e) {
                    displayValue = "計算エラー"; console.warn(`${prefectureName}のツールチップ処理でエラー: ${e.message}`);
                }

                d3.select(this).raise();
                tooltip.classed("hidden", false).html(`<strong>${prefectureName}</strong><br>${label}: ${displayValue}`);
            })
            .on("mousemove", function (event) {
                tooltip.style("top", event.pageY + 10 + "px").style("left", event.pageX + 10 + "px");
            })
            .on("mouseleave", function () {
                tooltip.classed("hidden", true);
            });

        updateMapColors();
    })
    .catch(function (error) {
        console.error("GeoJSONファイルの読み込みエラー:", error);
        document.querySelector("#map-container").innerHTML = "<p>地図データを読み込めませんでした。</p>";
    });