(function () {
  // Injecté dans la page Hermes360 après chargement. Lecture seule : ne clique sur rien.
  if (window.__hermesOverlay) return;
  window.__hermesOverlay = true;

  var CSS = [
    "#hx{position:fixed;left:0;right:0;bottom:0;max-height:55vh;overflow:auto;background:#fff;color:#1d2433;font:14px system-ui,sans-serif;z-index:2147483647;box-shadow:0 -4px 16px rgba(0,0,0,.25);border-radius:14px 14px 0 0}",
    "#hx header{position:sticky;top:0;background:#1f3a5f;color:#fff;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px}",
    "#hx header button{background:#f5b041;border:0;border-radius:8px;padding:4px 10px;font-weight:600}",
    "#hx .k{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;padding:8px}",
    "#hx .k div{background:#f4f6fa;border-radius:8px;padding:6px 8px;border-left:4px solid var(--c)}",
    "#hx .k b{display:block;font-size:20px}",
    "#hx ul{list-style:none;margin:0;padding:0 8px 10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}",
    "#hx li{background:#fff;border:1px solid #e3e7ef;border-left:4px solid var(--c);border-radius:8px;padding:6px 8px;font-size:12px}",
    "#hx li small{display:block;color:#6b7385}",
    "#hx .msg{padding:12px;color:#922b21}"
  ].join("");

  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  // Catégories de statuts Hermes360 (libellés relevés dans la grille)
  var CAT = [
    { k: "recep",   l: "Attente réception",   c: "#2e86de", t: /réception/i },
    { k: "entrant", l: "En ligne entrant",    c: "#27ae60", t: /en ligne.*entrant/i },
    { k: "manuel",  l: "En ligne manuel",     c: "#16a085", t: /en ligne.*manuel/i },
    { k: "dej",     l: "Pause déjeuner",      c: "#f39c12", t: /dej/i },
    { k: "postE",   l: "Post-travail entrant", c: "#8e44ad", t: /post.*entrant/i },
    { k: "postM",   l: "Post-travail manuel", c: "#c0392b", t: /post.*manuel/i },
    { k: "occ",     l: "Occupé",              c: "#7f8c8d", t: /occup/i },
    { k: "num",     l: "Numérotation",        c: "#d35400", t: /num/i },
    { k: "att",     l: "Attente",             c: "#2980b9", t: /^attente$/i },
    { k: "pause",   l: "Pause",               c: "#f1c40f", t: /pause/i }
  ];

  function cat(s) {
    for (var i = 0; i < CAT.length; i++) if (CAT[i].t.test(s)) return CAT[i];
    return { k: "autre", l: s || "Inconnu", c: "#999" };
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Trouve la grille des agents dans la page ou dans ses cadres (iframes)
  function findGrid() {
    var docs = [document];
    for (var i = 0; i < window.frames.length; i++) {
      try { docs.push(window.frames[i].document); } catch (e) {}
    }
    for (var d = 0; d < docs.length; d++) {
      var cells = docs[d].querySelectorAll("div.Cell");
      for (var c = 0; c < cells.length; c++) {
        if (/Attente|Occup|Pause|Num|En ligne/.test(cells[c].textContent)) {
          return cells[c].parentElement && cells[c].parentElement.parentElement;
        }
      }
    }
    return null;
  }

  // Lit la grille : une ligne par information, une colonne par agent (à partir de la 5e cellule)
  function read(grid) {
    var rows = Array.prototype.filter.call(grid.children, function (r) { return r.children.length > 4; });
    var labels = rows.map(function (r) { return (r.children[0].textContent || "").trim(); });
    function rowOf(pred) {
      for (var i = 0; i < labels.length; i++) if (pred(labels[i])) return rows[i];
      return null;
    }
    var rCode = rowOf(function (l) { return /^Code/i.test(l); });
    var rNom  = rowOf(function (l) { return /^Nom/i.test(l); });
    var rEt   = rowOf(function (l) { return /^Etat$/i.test(l.trim()); });
    var rEtT  = rowOf(function (l) { return /Etat/i.test(l) && /t[ée]l/i.test(l); });
    var rDur  = rowOf(function (l) { return /^Dur/i.test(l); });
    if (!rCode || !rNom) return null;

    var out = [];
    for (var i = 4; i < rCode.children.length; i++) {
      var nomCell = rNom.children[i];
      var nom = nomCell ? nomCell.textContent.trim().replace(/\s+/g, " ") : "";
      if (!nom) continue;
      var stCell = (rEtT && rEtT.children[i]) || (rEt && rEt.children[i]);
      var durCell = rDur && rDur.children[i];
      out.push({
        nom: nom,
        statut: stCell ? stCell.textContent.trim() : "",
        duree: durCell ? durCell.textContent.trim() : ""
      });
    }
    return out;
  }

  function render(list) {
    var box = document.getElementById("hx");
    if (!box) {
      box = document.createElement("div");
      box.id = "hx";
      document.body.appendChild(box);
    }

    var head = '<header><span>Hermes360 · ' + new Date().toLocaleTimeString("fr-FR") +
      '</span><button id="hx-refresh">Actualiser</button></header>';

    if (!list) {
      box.innerHTML = head + '<div class="msg">Ouvrez la liste des agents dans Hermes360 pour afficher les chiffres.</div>';
    } else {
      var counts = {};
      list.forEach(function (a) { var c = cat(a.statut).k; counts[c] = (counts[c] || 0) + 1; });

      var kpis = '<div class="k"><div style="--c:#1f3a5f"><b>' + list.length + '</b>Agents affichés</div>';
      CAT.forEach(function (c) {
        if (counts[c.k]) kpis += '<div style="--c:' + c.c + '"><b>' + counts[c.k] + '</b>' + esc(c.l) + '</div>';
      });
      kpis += '</div>';

      var items = '<ul>' + list.map(function (a) {
        var c = cat(a.statut);
        return '<li style="--c:' + c.c + '"><b>' + esc(a.nom) + '</b><small>' + esc(c.l) +
          (a.duree ? ' · ' + esc(a.duree) : '') + '</small></li>';
      }).join("") + '</ul>';

      box.innerHTML = head + kpis + items;
    }

    var btn = document.getElementById("hx-refresh");
    if (btn) btn.onclick = tick;
  }

  function tick() {
    var g = findGrid();
    render(g ? read(g) : null);
  }

  tick();
  setInterval(tick, 30000);
})();
