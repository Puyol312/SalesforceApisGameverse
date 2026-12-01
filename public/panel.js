(function () {
  var keyInput = document.getElementById("adminKey");
  var connectBtn = document.getElementById("connectBtn");
  var resetAllBtn = document.getElementById("resetAllBtn");
  var statusEl = document.getElementById("status");
  var systemsEl = document.getElementById("systems");
  var logEl = document.getElementById("log");

  var adminKey = sessionStorage.getItem("adminKey") || "";
  var timer = null;
  var cards = {};
  var scenariosBuilt = false;

  keyInput.value = adminKey;

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.className = "status" + (isError ? " error" : "");
  }

  function api(method, path, body) {
    return fetch("/admin" + path, {
      method: method,
      headers: { "x-admin-key": adminKey, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (res) {
      if (res.status === 401) throw new Error("CLAVE INCORRECTA");
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data.message || data.error || "ERROR " + res.status);
        return data;
      });
    });
  }

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function buildCard(system, scenarios) {
    var card = el("div", "card");
    card.appendChild(el("h3", null, "SISTEMA " + system.id + " (" + system.clientId + ")"));

    var state = el("div", "row");
    card.appendChild(state);

    var select = el("select");
    var groups = { jwt: el("optgroup"), data: el("optgroup") };
    groups.jwt.label = "JWT / TOKEN";
    groups.data.label = "DATA";
    scenarios.forEach(function (s) {
      var opt = el("option", null, s.name);
      opt.value = s.name;
      opt.title = s.description;
      groups[s.area].appendChild(opt);
    });
    select.appendChild(groups.jwt);
    select.appendChild(groups.data);

    var times = el("input");
    times.type = "number";
    times.min = "1";
    times.placeholder = "veces";
    times.title = "Vacio = persistente";

    var selRow = el("div", "row");
    selRow.appendChild(select);
    selRow.appendChild(times);
    card.appendChild(selRow);

    var desc = el("div", "meta");
    card.appendChild(desc);
    function updateDesc() {
      var found = scenarios.filter(function (s) { return s.name === select.value; })[0];
      desc.textContent = found ? found.description : "";
    }
    select.addEventListener("change", updateDesc);
    updateDesc();

    var btnRow = el("div", "row");
    var applyBtn = el("button", null, "APLICAR");
    applyBtn.type = "button";
    var clearBtn = el("button", null, "LIMPIAR");
    clearBtn.type = "button";
    btnRow.appendChild(applyBtn);
    btnRow.appendChild(clearBtn);
    card.appendChild(btnRow);

    var stats = el("div", "meta");
    card.appendChild(stats);

    applyBtn.addEventListener("click", function () {
      var body = { scenario: select.value };
      if (times.value !== "") body.times = Number(times.value);
      api("PUT", "/systems/" + system.id + "/scenario", body)
        .then(refresh)
        .catch(function (e) { setStatus(e.message, true); });
    });
    clearBtn.addEventListener("click", function () {
      api("DELETE", "/systems/" + system.id + "/scenario")
        .then(refresh)
        .catch(function (e) { setStatus(e.message, true); });
    });

    systemsEl.appendChild(card);
    return { card: card, state: state, stats: stats, applyBtn: applyBtn, clearBtn: clearBtn, select: select, times: times };
  }

  function updateCard(c, system) {
    c.card.classList.toggle("disabled", !system.enabled);
    [c.applyBtn, c.clearBtn, c.select, c.times].forEach(function (x) { x.disabled = !system.enabled; });

    c.state.textContent = "";
    if (!system.enabled) {
      c.state.appendChild(el("span", "badge err", "DESHABILITADO (sin secret)"));
    } else if (system.scenario) {
      var label = system.scenario.scenario +
        (system.scenario.remaining !== null ? " (quedan " + system.scenario.remaining + ")" : " (persistente)");
      c.state.appendChild(el("span", "badge err", "ERROR: " + label));
    } else {
      c.state.appendChild(el("span", "badge", "OK"));
    }

    var s = system.stats;
    c.stats.textContent = "requests: " + s.requests + " | errores: " + s.errors +
      " | ultima: " + (s.lastSeen ? new Date(s.lastSeen).toLocaleTimeString() + " " + s.lastEndpoint + " -> " + (s.lastStatus === 0 ? "ABORT" : s.lastStatus) : "-");
  }

  function renderLog(activity) {
    logEl.textContent = "";
    activity.forEach(function (a) {
      var tr = el("tr");
      var bad = a.status === 0 || a.status >= 400;
      tr.appendChild(el("td", null, new Date(a.time).toLocaleTimeString()));
      tr.appendChild(el("td", null, a.systemId === null ? "?" : "system-" + a.systemId));
      tr.appendChild(el("td", null, a.method + " " + a.endpoint));
      tr.appendChild(el("td", bad ? "bad" : null, a.status === 0 ? "ABORT" : String(a.status)));
      tr.appendChild(el("td", null, a.scenario || "-"));
      tr.appendChild(el("td", null, String(a.ms)));
      logEl.appendChild(tr);
    });
  }

  function refresh() {
    return api("GET", "/systems").then(function (data) {
      if (!scenariosBuilt) {
        systemsEl.textContent = "";
        data.systems.forEach(function (s) { cards[s.id] = buildCard(s, data.scenarios); });
        scenariosBuilt = true;
      }
      data.systems.forEach(function (s) { updateCard(cards[s.id], s); });
      renderLog(data.activity);
      setStatus("CONECTADO - actualizado " + new Date().toLocaleTimeString(), false);
    });
  }

  function start() {
    adminKey = keyInput.value.trim();
    if (!adminKey) { setStatus("INGRESA LA ADMIN KEY", true); return; }
    sessionStorage.setItem("adminKey", adminKey);
    if (timer) clearInterval(timer);
    refresh().then(function () {
      timer = setInterval(function () {
        refresh().catch(function (e) { setStatus(e.message, true); });
      }, 5000);
    }).catch(function (e) {
      setStatus(e.message, true);
      if (timer) { clearInterval(timer); timer = null; }
    });
  }

  connectBtn.addEventListener("click", start);
  keyInput.addEventListener("keydown", function (e) { if (e.key === "Enter") start(); });
  resetAllBtn.addEventListener("click", function () {
    if (!adminKey) { setStatus("INGRESA LA ADMIN KEY", true); return; }
    api("DELETE", "/systems").then(refresh).catch(function (e) { setStatus(e.message, true); });
  });

  if (adminKey) start();
})();
