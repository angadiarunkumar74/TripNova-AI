/* Website-wide colour theme picker. Changes header, buttons, cards, Trip Tools - the whole site. Saved on this device. */
(function () {
  var THEMES = [
    ["tripnova", "TRIPNOVA Teal", "#0e9aa0"], ["ocean", "Ocean", "#0e7490"], ["sunset", "Sunset", "#c2410c"],
    ["forest", "Forest", "#166534"], ["royal", "Royal", "#6d28d9"], ["rose", "Rose", "#be185d"], ["classic", "Classic Navy", "#1e3a5f"]
  ];
  function get() { try { return localStorage.getItem("yatraTheme") || "tripnova"; } catch (e) { return "tripnova"; } }
  function apply(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("yatraTheme", t); } catch (e) {}
    var c = THEMES.filter(function (x) { return x[0] === t; })[0];
    var m = document.getElementById("metaTheme"); if (m && c) m.setAttribute("content", c[2]);
    var rows = document.querySelectorAll("#themePick .tp-row");
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle("on", rows[i].getAttribute("data-t") === t);
  }
  document.documentElement.setAttribute("data-theme", get());
  function build() {
    if (document.getElementById("themePick")) return;
    var box = document.createElement("div");
    box.id = "themePick";
    box.innerHTML = '<button class="tp-btn" type="button" aria-label="Change website theme">🎨 Theme</button><div class="tp-menu"></div>';
    var menu = box.querySelector(".tp-menu");
    THEMES.forEach(function (t) {
      var d = document.createElement("div");
      d.className = "tp-row"; d.setAttribute("data-t", t[0]);
      d.innerHTML = '<span class="tp-dot" style="background:' + t[2] + '"></span>' + t[1];
      d.onclick = function () { apply(t[0]); box.classList.remove("open"); };
      menu.appendChild(d);
    });
    box.querySelector(".tp-btn").onclick = function () { box.classList.toggle("open"); };
    document.body.appendChild(box);
    apply(get());
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
