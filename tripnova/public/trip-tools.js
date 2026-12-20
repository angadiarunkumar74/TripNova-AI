/* Yatra Trip Tools: weather & rain plan, stays/food/safety finder, money split, transport estimate, notes. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function LS(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function val(id) { var e = document.getElementById(id); return e ? String(e.value || "").trim() : ""; }
  function guessDest() { return val("cityChoice") || val("dest") || window.currentCity || ""; }
  function guessStart() { return val("start") || val("loc_city") || (window.profile && window.profile.city) || ""; }
  function rad(x) { return x * Math.PI / 180; }
  function km(a, b) { var R = 6371, dLa = rad(b.lat - a.lat), dLo = rad(b.lng - a.lng), h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
  async function geocode(t) {
    if (!window.yatraPlacesCall) throw new Error("Search service is not ready yet");
    var r = await window.yatraPlacesCall({ kind: "geocode", text: t });
    var c = (r.candidates || [])[0];
    if (!c) throw new Error("Place not found: " + t);
    return { name: c.label || c.name, lat: c.lat, lng: c.lng };
  }
  var loc = null, tab = "weather", cat = "hotel", picks = [], rainDays = [];
  var CATS = {
    hotel: ["🏨 Hotels", "accommodation.hotel"],
    home: ["🏡 Homestays", "accommodation.guest_house,accommodation.hostel,accommodation.apartment"],
    food: ["🍛 Food", "catering.restaurant"],
    indoor: ["☔ Indoor (rain plan)", "entertainment.museum,religion.place_of_worship,commercial.shopping_mall"],
    hospital: ["🏥 Hospitals", "healthcare.hospital"],
    pharmacy: ["💊 Pharmacy", "healthcare.pharmacy"],
    police: ["👮 Police", "service.police"],
    fuel: ["⛽ Fuel", "service.vehicle.fuel"],
    parking: ["🅿️ Parking", "parking"],
    transit: ["🚌 Bus / Rail", "public_transport"]
  };
  var css = document.createElement("style");
  css.textContent =
    ".tt-fab{position:fixed;left:14px;bottom:18px;z-index:99998;border:0;border-radius:999px;padding:12px 16px;background:var(--indigo,#1e3a5f);color:#fff;font:700 14px Inter,system-ui,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.28);cursor:pointer}" +
    ".tt-sheet{position:fixed;inset:0;z-index:100000;background:var(--bg,#f6f3ea);overflow:auto;display:none;font-family:Inter,system-ui,sans-serif;color:var(--ink,#222)}" +
    ".tt-sheet.open{display:block}.tt-top{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:linear-gradient(120deg,var(--indigo,#1e3a5f),var(--indigo-d,#152a45));color:#fff}" +
    ".tt-top b{font-size:17px}.tt-x{border:0;background:rgba(255,255,255,.2);color:#fff;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer}" +
    ".tt-tabs{display:flex;gap:6px;overflow-x:auto;padding:10px 12px;background:var(--card,#fff);border-bottom:1px solid var(--line,#ddd)}" +
    ".tt-tabs button,.tt-chip{border:1px solid var(--line,#ddd);background:#fff;color:var(--ink,#222);border-radius:999px;padding:8px 13px;font-weight:600;font-size:13px;white-space:nowrap;cursor:pointer}" +
    ".tt-tabs button.on,.tt-chip.on{background:var(--indigo,#1e3a5f);color:#fff;border-color:var(--indigo,#1e3a5f)}" +
    ".tt-body{max-width:820px;margin:0 auto;padding:14px}.tt-card{background:var(--card,#fff);border:1px solid var(--line,#ddd);border-radius:16px;padding:14px;margin-bottom:12px}" +
    ".tt-card h3{margin:0 0 8px}.tt-row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.tt-row>*{flex:1;min-width:120px}" +
    ".tt-sheet input,.tt-sheet textarea,.tt-sheet select{width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid var(--line,#ddd);border-radius:12px;font:inherit;background:#fff;color:#222}" +
    ".tt-btn{border:0;border-radius:12px;padding:10px 14px;background:var(--indigo,#1e3a5f);color:#fff;font-weight:700;cursor:pointer}.tt-btn.alt{background:var(--gold,#c9962e)}" +
    ".tt-warn{background:#fff4e5;border:1px solid #f59e0b;color:#7a4a00;border-radius:12px;padding:10px 12px;margin:8px 0}.tt-ok{background:#e9f7ef;border:1px solid #86d3a3;color:#1d5a3a;border-radius:12px;padding:10px 12px;margin:8px 0}" +
    ".tt-item{padding:10px 0;border-bottom:1px solid var(--line,#eee)}.tt-item:last-child{border:0}.tt-muted{color:#64748b;font-size:12px}" +
    ".tt-sheet table{width:100%;border-collapse:collapse;font-size:13px}.tt-sheet td,.tt-sheet th{border:1px solid var(--line,#ddd);padding:6px;text-align:left;vertical-align:top}";
  document.head.appendChild(css);

  var fab = document.createElement("button");
  fab.className = "tt-fab"; fab.textContent = "🧰 Trip Tools";
  var sheet = document.createElement("div");
  sheet.className = "tt-sheet";
  sheet.innerHTML = '<div class="tt-top"><b>🧰 Trip Tools</b><button class="tt-x" type="button">✕ Close</button></div><div class="tt-tabs"></div><div class="tt-body"></div>';
  var TABS = [["weather", "🌦️ Weather"], ["nearby", "🏨 Stays & Food"], ["safety", "🆘 Safety"], ["money", "💰 Money"], ["plan", "🧳 Plan"]];
  function drawTabs() {
    $(".tt-tabs", sheet).innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("");
  }
  var body = function () { return $(".tt-body", sheet); };

  function locBox() {
    return '<div class="tt-card"><b>📍 Destination</b><div class="tt-row"><input id="ttPlace" placeholder="Type a city or place" value="' + esc(loc ? loc.name : guessDest()) + '"><button class="tt-btn" id="ttFind" type="button">Find</button></div><div class="tt-muted" id="ttLocMsg">' + (loc ? "Using: " + esc(loc.name) : "Pick a destination to begin.") + "</div></div>";
  }
  async function needLoc() {
    var t = val("ttPlace") || ($("#ttPlace", sheet) || {}).value || "";
    t = String(t).trim();
    if (loc && (!t || loc.query === t)) return loc;
    if (!t) throw new Error("Please type a destination first.");
    var g = await geocode(t); g.query = t; loc = g; return loc;
  }
  function msg(h, cls) { var m = $("#ttOut", sheet); if (m) m.innerHTML = cls ? '<div class="' + cls + '">' + h + "</div>" : h; }

  /* ---------- Weather ---------- */
  var ICON = function (c) { return c === 0 ? "☀️" : c <= 3 ? "⛅" : c <= 48 ? "🌫️" : c <= 67 ? "🌧️" : c <= 77 ? "❄️" : c <= 82 ? "🌦️" : "⛈️"; };
  async function loadWeather() {
    msg("Loading forecast…");
    try {
      var l = await needLoc();
      $("#ttLocMsg", sheet).textContent = "Using: " + l.name;
      var r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + l.lat + "&longitude=" + l.lng + "&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7");
      if (!r.ok) throw new Error("Weather service error");
      var d = (await r.json()).daily, rows = "", rain = [];
      var hm = function (s) { return String(s).slice(11, 16); };
      for (var i = 0; i < d.time.length; i++) {
        var day = new Date(d.time[i]).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
        var p = d.precipitation_probability_max[i] || 0;
        if (p >= 50) rain.push(day);
        rows += '<div class="tt-item">' + ICON(d.weathercode[i]) + " <b>" + esc(day) + "</b> · " + Math.round(d.temperature_2m_max[i]) + "° / " + Math.round(d.temperature_2m_min[i]) + "° · 🌧️ " + p + '%<div class="tt-muted">🌅 ' + hm(d.sunrise[i]) + " · 🌇 " + hm(d.sunset[i]) + " (best light for viewpoints, beaches, temples)</div></div>";
      }
      rainDays = rain;
      var alert = rain.length
        ? '<div class="tt-warn">☔ <b>Rain likely on: ' + esc(rain.join(", ")) + '.</b> Keep indoor places (museums, temples, malls) for those days and outdoor places for clear days.<div class="tt-row"><button class="tt-btn alt" data-go="indoor">Show indoor places</button></div></div><div class="tt-card"><h3>🎒 Rain-ready packing</h3>' +
          ["Umbrella / raincoat", "Waterproof bag cover", "Extra pair of clothes", "Quick-dry footwear", "Power bank in a zip pouch", "Medicines in a waterproof pouch"].map(function (x) { return '<label style="display:block;margin:6px 0"><input type="checkbox" style="width:auto"> ' + x + "</label>"; }).join("") + "</div>"
        : '<div class="tt-ok">☀️ No heavy rain expected in the next 7 days.</div>';
      msg(alert + '<div class="tt-card"><h3>7-day forecast</h3>' + rows + '<div class="tt-muted">Source: Open-Meteo</div></div>');
    } catch (e) { msg(esc(e.message || "Could not load weather"), "tt-warn"); }
  }

  /* ---------- Nearby ---------- */
  async function loadNearby() {
    msg("Searching nearby…");
    try {
      var l = await needLoc();
      $("#ttLocMsg", sheet).textContent = "Using: " + l.name;
      var r = await window.yatraPlacesCall({ kind: "geoapify", categories: CATS[cat][1], lat: l.lat, lng: l.lng, radiusMeters: cat === "hospital" || cat === "police" || cat === "fuel" ? 25000 : 12000, limit: 25 });
      var list = (r.places || []).slice().sort(function (a, b) { return (a.distanceKm == null ? 1e9 : a.distanceKm) - (b.distanceKm == null ? 1e9 : b.distanceKm); });
      lastList = list;
      if (!list.length) return msg("Nothing found within range. Try another category or a bigger town.", "tt-warn");
      msg('<div class="tt-muted">Tick up to 3 places to compare them.</div><div id="ttCmp"></div>' + list.map(function (p, i) {
        return '<div class="tt-item"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" style="width:auto;margin-top:4px" data-i="' + i + '"><span><b>' + esc(p.name) + "</b><br>" +
          '<span class="tt-muted">' + (p.distanceKm != null ? p.distanceKm.toFixed(1) + " km · " : "") + esc(p.address || p.locality || "") + "</span></span></label>" +
          (p.lat != null ? '<a href="https://www.google.com/maps/search/?api=1&query=' + p.lat + "," + p.lng + '" target="_blank" rel="noopener" class="tt-muted">Open in Maps ↗</a>' : "") + "</div>";
      }).join(""));
      picks = [];
    } catch (e) { msg(esc(e.message || "Search failed"), "tt-warn"); }
  }
  var lastList = [];
  function drawCompare() {
    var box = $("#ttCmp", sheet); if (!box) return;
    if (picks.length < 2) { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="tt-card"><b>Compare</b><table><tr><th></th>' + picks.map(function (i) { return "<th>" + esc(lastList[i].name) + "</th>"; }).join("") + "</tr><tr><td>Distance</td>" +
      picks.map(function (i) { var d = lastList[i].distanceKm; return "<td>" + (d != null ? d.toFixed(1) + " km" : "–") + "</td>"; }).join("") + "</tr><tr><td>Area</td>" + picks.map(function (i) { return "<td>" + esc(lastList[i].address || lastList[i].locality || "–") + "</td>"; }).join("") + "</tr></table></div>";
  }

  /* ---------- Money ---------- */
  function money() { return LS("yatraMoney") || { daily: "", members: "", items: [] }; }
  function drawMoney() {
    var m = money(), names = m.members.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var total = m.items.reduce(function (a, x) { return a + x.amt; }, 0), today = new Date().toDateString();
    var spentToday = m.items.filter(function (x) { return x.day === today; }).reduce(function (a, x) { return a + x.amt; }, 0);
    var left = m.daily ? Number(m.daily) - spentToday : null, settle = "";
    if (names.length > 1 && total > 0) {
      var share = total / names.length, bal = {};
      names.forEach(function (n) { bal[n] = -share; });
      m.items.forEach(function (x) { if (bal[x.by] !== undefined) bal[x.by] += x.amt; });
      var cr = [], db = [];
      names.forEach(function (n) { if (bal[n] > 1) cr.push([n, bal[n]]); else if (bal[n] < -1) db.push([n, -bal[n]]); });
      var lines = [];
      db.forEach(function (d) { cr.forEach(function (c) { var t = Math.min(d[1], c[1]); if (t > 1) { lines.push(d[0] + " pays " + c[0] + " ₹" + Math.round(t)); d[1] -= t; c[1] -= t; } }); });
      settle = '<div class="tt-card"><h3>🤝 Who owes whom</h3>' + (lines.length ? lines.map(esc).join("<br>") : "All settled 🎉") + "</div>";
    }
    body().innerHTML = '<div class="tt-card"><h3>💰 Trip money</h3><div class="tt-row"><input id="mDaily" type="number" placeholder="Daily budget (₹)" value="' + esc(m.daily) + '"><input id="mMem" placeholder="Travellers, e.g. Asha, Ravi, Kiran" value="' + esc(m.members) + '"></div>' +
      '<div class="tt-row"><button class="tt-btn" id="mSave" type="button">Save</button></div>' +
      (left != null ? '<div class="' + (left < 0 ? "tt-warn" : "tt-ok") + '">Spent today ₹' + Math.round(spentToday) + " · " + (left < 0 ? "over by ₹" + Math.round(-left) : "₹" + Math.round(left) + " left today") + "</div>" : "") + "</div>" +
      '<div class="tt-card"><h3>Add expense</h3><div class="tt-row"><input id="eLabel" placeholder="What for? (food, ticket…)"><input id="eAmt" type="number" placeholder="Amount ₹"><select id="eBy">' + (names.length ? names : ["Me"]).map(function (n) { return "<option>" + esc(n) + "</option>"; }).join("") + '</select></div><button class="tt-btn alt" id="eAdd" type="button">Add</button></div>' +
      '<div class="tt-card"><h3>Expenses (₹' + Math.round(total) + ")</h3>" + (m.items.length ? m.items.map(function (x, i) { return '<div class="tt-item">' + esc(x.label) + " · <b>₹" + Math.round(x.amt) + "</b> · " + esc(x.by) + ' <a href="#" data-del="' + i + '" style="float:right">remove</a></div>'; }).join("") : '<div class="tt-muted">Nothing added yet.</div>') + "</div>" + settle;
  }

  /* ---------- Plan ---------- */
  var RATE = { bus: [1.6, 45], train: [1.1, 55], car: [0, 45] };
  function drawPlan() {
    var n = LS("yatraNotes") || {};
    body().innerHTML = '<div class="tt-card"><h3>🚗 Transport estimate</h3><div class="tt-row"><input id="pFrom" placeholder="From" value="' + esc(guessStart()) + '"><input id="pTo" placeholder="To" value="' + esc(guessDest()) + '"></div>' +
      '<div class="tt-row"><input id="pTime" type="time" value="08:00"><input id="pMil" type="number" placeholder="Car mileage km/l" value="15"><input id="pFuel" type="number" placeholder="Fuel ₹/litre" value="105"></div><button class="tt-btn" id="pGo" type="button">Estimate</button><div id="ttOut" style="margin-top:10px"></div></div>' +
      '<div class="tt-card"><h3>📝 Trip notes & memories</h3><div class="tt-row"><input id="nPlace" placeholder="Place name"></div><textarea id="nText" rows="3" placeholder="What did you enjoy? Tips for next time…"></textarea><div class="tt-row"><button class="tt-btn" id="nSave" type="button">Save note</button></div>' +
      Object.keys(n).map(function (k) { return '<div class="tt-item"><b>' + esc(k) + "</b><br>" + esc(n[k]) + "</div>"; }).join("") + "</div>";
  }
  async function estimate() {
    msg("Calculating…");
    try {
      var a = await geocode(val("pFrom") || ($("#pFrom", sheet) || {}).value), b = await geocode(($("#pTo", sheet) || {}).value);
      var road = km(a, b) * 1.3, mil = Number(($("#pMil", sheet) || {}).value) || 15, fuel = Number(($("#pFuel", sheet) || {}).value) || 105;
      var t0 = ($("#pTime", sheet) || {}).value || "08:00", h0 = Number(t0.slice(0, 2)), m0 = Number(t0.slice(3, 5));
      var arr = function (kmph) { var mins = Math.round(road / kmph * 60), t = h0 * 60 + m0 + mins, d = Math.floor(t / 1440), tt = t % 1440; return String(Math.floor(tt / 60)).padStart(2, "0") + ":" + String(tt % 60).padStart(2, "0") + (d ? " (+" + d + " day)" : ""); };
      var hrs = function (kmph) { return (road / kmph).toFixed(1) + " h"; };
      var carCost = Math.round(road / mil * fuel);
      msg('<table><tr><th>Mode</th><th>Approx. cost</th><th>Time</th><th>Arrive</th></tr>' +
        "<tr><td>🚌 Bus</td><td>₹" + Math.round(road * RATE.bus[0]) + "</td><td>" + hrs(RATE.bus[1]) + "</td><td>" + arr(RATE.bus[1]) + "</td></tr>" +
        "<tr><td>🚆 Train</td><td>₹" + Math.round(road * RATE.train[0]) + "</td><td>" + hrs(RATE.train[1]) + "</td><td>" + arr(RATE.train[1]) + "</td></tr>" +
        "<tr><td>🚗 Own car (fuel)</td><td>₹" + carCost + "</td><td>" + hrs(RATE.car[1]) + "</td><td>" + arr(RATE.car[1]) + "</td></tr></table>" +
        '<div class="tt-muted">≈ ' + Math.round(road) + " km by road (straight-line × 1.3). Rough guide only: check real fares and timetables, and add tolls for cars. Hotel check-in is usually ~12:00 and check-out ~11:00.</div>" +
        '<div class="tt-row"><button class="tt-btn alt" id="pShare" type="button">Share on WhatsApp</button></div>');
      sheet._share = "🧭 Trip: " + a.name + " → " + b.name + "\n≈" + Math.round(road) + " km\nBus ₹" + Math.round(road * RATE.bus[0]) + " · Train ₹" + Math.round(road * RATE.train[0]) + " · Car fuel ₹" + carCost;
    } catch (e) { msg(esc(e.message || "Could not estimate"), "tt-warn"); }
  }

  /* ---------- Safety ---------- */
  function drawSafety() {
    var nums = [["112", "All emergencies"], ["100", "Police"], ["108", "Ambulance"], ["101", "Fire"], ["1363", "Tourist helpline"], ["1091", "Women helpline"]];
    body().innerHTML = '<div class="tt-card"><h3>🆘 Emergency numbers (India)</h3>' + nums.map(function (n) { return '<div class="tt-item"><a href="tel:' + n[0] + '"><b>' + n[0] + "</b></a> · " + n[1] + "</div>"; }).join("") + "</div>" +
      '<div class="tt-card"><h3>Find help nearby</h3><div class="tt-row"><button class="tt-btn" data-go="hospital">🏥 Hospitals</button><button class="tt-btn" data-go="police">👮 Police</button><button class="tt-btn" data-go="pharmacy">💊 Pharmacy</button></div></div>' +
      '<div class="tt-card"><h3>📍 Share my location</h3><div class="tt-muted">Sends your current location once via WhatsApp (not live tracking).</div><div class="tt-row"><button class="tt-btn alt" id="sShare" type="button">Share via WhatsApp</button></div><div id="ttOut"></div></div>';
  }

  function render() {
    drawTabs();
    if (tab === "money") return drawMoney();
    if (tab === "plan") return drawPlan();
    if (tab === "safety") return drawSafety();
    if (tab === "weather") {
      body().innerHTML = locBox() + '<div class="tt-row"><button class="tt-btn" id="wGo" type="button">Check weather</button></div><div id="ttOut"></div>';
    } else {
      body().innerHTML = locBox() + '<div class="tt-row" style="flex-wrap:wrap">' + Object.keys(CATS).map(function (k) { return '<button class="tt-chip ' + (k === cat ? "on" : "") + '" data-c="' + k + '">' + CATS[k][0] + "</button>"; }).join("") + '</div><div class="tt-row"><button class="tt-btn" id="nGo" type="button">Search nearby</button></div><div id="ttOut"></div>';
    }
  }

  sheet.addEventListener("click", function (e) {
    var t = e.target;
    if (t.closest(".tt-x")) return sheet.classList.remove("open");
    var tb = t.closest("[data-t]"); if (tb) { tab = tb.getAttribute("data-t"); return render(); }
    var ch = t.closest("[data-c]"); if (ch) { cat = ch.getAttribute("data-c"); render(); return loadNearby(); }
    var go = t.closest("[data-go]"); if (go) { cat = go.getAttribute("data-go"); tab = "nearby"; render(); return loadNearby(); }
    var del = t.closest("[data-del]"); if (del) { e.preventDefault(); var m = money(); m.items.splice(Number(del.getAttribute("data-del")), 1); LS("yatraMoney", m); return drawMoney(); }
    if (t.id === "ttFind") { loc = null; return tab === "weather" ? loadWeather() : loadNearby(); }
    if (t.id === "wGo") return loadWeather();
    if (t.id === "nGo") return loadNearby();
    if (t.id === "pGo") return estimate();
    if (t.id === "pShare") return window.open("https://wa.me/?text=" + encodeURIComponent(sheet._share || ""), "_blank");
    if (t.id === "mSave") { var m1 = money(); m1.daily = $("#mDaily", sheet).value; m1.members = $("#mMem", sheet).value; LS("yatraMoney", m1); return drawMoney(); }
    if (t.id === "eAdd") { var m2 = money(), a = Number($("#eAmt", sheet).value); if (!a) return; m2.items.push({ label: $("#eLabel", sheet).value || "Expense", amt: a, by: $("#eBy", sheet).value, day: new Date().toDateString() }); LS("yatraMoney", m2); return drawMoney(); }
    if (t.id === "nSave") { var n = LS("yatraNotes") || {}, k = $("#nPlace", sheet).value.trim(), v = $("#nText", sheet).value.trim(); if (k && v) { n[k] = v; LS("yatraNotes", n); drawPlan(); } return; }
    if (t.id === "sShare") {
      if (!navigator.geolocation) return msg("GPS is not available on this device.", "tt-warn");
      msg("Getting your location…");
      navigator.geolocation.getCurrentPosition(function (p) { window.open("https://wa.me/?text=" + encodeURIComponent("📍 My location: https://www.google.com/maps?q=" + p.coords.latitude + "," + p.coords.longitude), "_blank"); msg("Opened WhatsApp.", "tt-ok"); }, function () { msg("Location permission was denied or unavailable.", "tt-warn"); }, { enableHighAccuracy: true, timeout: 15000 });
    }
  });
  sheet.addEventListener("change", function (e) {
    var i = e.target.getAttribute && e.target.getAttribute("data-i");
    if (i == null) return;
    i = Number(i);
    if (e.target.checked) { if (picks.length >= 3) { e.target.checked = false; return; } picks.push(i); } else picks = picks.filter(function (x) { return x !== i; });
    drawCompare();
  });
  fab.onclick = function () { sheet.classList.add("open"); render(); };
  function mount() { document.body.appendChild(fab); document.body.appendChild(sheet); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
