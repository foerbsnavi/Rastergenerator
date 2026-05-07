/* ─────────────────────────────────────────────────────────────
   raster.js — UI-Controller, URL-State, Snapshots, Drag, Hotkeys.
   ───────────────────────────────────────────────────────────── */

(function () {
  "use strict";

  const PAPER = {
    A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420],
    A4: [210, 297],  A5: [148, 210], A6: [105, 148], A7: [74, 105],
    B4: [250, 353],  B5: [176, 250],
    LETTER: [216, 279], LEGAL: [216, 356]
  };

  const TYPE_HINTS = {
    lines:   "Klassische horizontale + vertikale Linien.",
    dots:    "Gleichmäßiges Punktraster (Bullet Journal).",
    squares: "Karo: gleicher Abstand horizontal und vertikal.",
    mm:      "Millimeterpapier mit drei Hierarchie-Ebenen (1 / 5 / 10 mm).",
    iso:     "Isometrisches Raster, 60° für 3D-Skizzen.",
    hex:     "Hexagonale Wabenstruktur.",
    polar:   "Konzentrische Kreise und optionale Strahlen.",
    music:   "5er-Notenliniensysteme mit Systemabstand.",
    ruled:   "Lineatur 1.–4. Klasse für Schreibübungen.",
    log:     "Logarithmisches Diagrammpapier (1–9 pro Dekade)."
  };

  const STORAGE_KEY = "raster_snapshots_v1";

  const $  = (id) => document.getElementById(id);
  const qs = (sel, ctx = document) => ctx.querySelector(sel);
  const qsa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");

  let renderRaf = 0;
  let lastOpts = null;
  let snapshots = [];
  let defaultState = null; // Form-Defaults zum Vergleich für URL-State

  // ── Form-Felder, die in URL/Snapshot serialisiert werden ─────
  const FIELDS = [
    "paper","custom_w","custom_h","margin_top","margin_right","margin_bottom","margin_left","margin_link",
    "bg_color","border","grid_type",
    "h_spacing","v_spacing","dot_spacing","dot_size","iso_spacing","hex_size",
    "polar_step","polar_rays","music_line_gap","music_system_gap","ruled_class","ruled_scale",
    "log_decades_x","log_decades_y",
    "thickness","color","line_style","emphasize","separate_axis_colors","color_h","color_v",
    "layer2_enabled","layer2_type","layer2_spacing","layer2_thickness","layer2_color",
    "rotation","curve_amp","curve_freq",
    "rulers_enabled","rulers_unit","rulers_position",
    "punch_type",
    "header_enabled","header_text","header_size","header_position","header_date"
  ];
  const RADIO_FIELDS = ["orientation","rotation_target","curve_mode"];

  // ── State ↔ Form ─────────────────────────────────────────────
  function getFieldValue(id) {
    const el = $(id);
    if (!el) return null;
    if (el.type === "checkbox") return el.checked ? "1" : "0";
    return el.value;
  }
  function setFieldValue(id, val) {
    const el = $(id);
    if (!el) return false;
    if (el.type === "checkbox") el.checked = (val === "1" || val === true || val === 1);
    else el.value = val;
    return true;
  }

  function captureDefaults() {
    const d = {};
    for (const id of FIELDS) d[id] = getFieldValue(id);
    for (const name of RADIO_FIELDS) {
      const r = qs(`input[name="${name}"]:checked`);
      d[name] = r ? r.value : "";
    }
    defaultState = d;
  }

  function serializeState(onlyDiff) {
    const params = new URLSearchParams();
    for (const id of FIELDS) {
      const v = getFieldValue(id);
      if (v === null || v === "") continue;
      if (onlyDiff && defaultState && defaultState[id] === v) continue;
      params.set(id, v);
    }
    for (const name of RADIO_FIELDS) {
      const r = qs(`input[name="${name}"]:checked`);
      if (!r) continue;
      if (onlyDiff && defaultState && defaultState[name] === r.value) continue;
      params.set(name, r.value);
    }
    return params.toString();
  }

  function applyState(params) {
    for (const [k, v] of params) {
      if (RADIO_FIELDS.includes(k)) {
        const r = qs(`input[name="${k}"][value="${v}"]`);
        if (r) r.checked = true;
      } else {
        setFieldValue(k, v);
      }
    }
  }

  // ── Eingaben → opts ─────────────────────────────────────────
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function collectOptions() {
    const paperKey = $("paper").value;
    let pw, ph;
    if (paperKey === "CUSTOM") {
      pw = clamp(parseFloat($("custom_w").value) || 210, 10, 2000);
      ph = clamp(parseFloat($("custom_h").value) || 297, 10, 2000);
    } else { [pw, ph] = PAPER[paperKey] || PAPER.A4; }

    const orientation = qs('input[name="orientation"]:checked').value;
    if (orientation === "landscape" && pw < ph) [pw, ph] = [ph, pw];
    if (orientation === "portrait"  && pw > ph) [pw, ph] = [ph, pw];

    let mt = parseFloat($("margin_top").value)    || 0;
    let mr = parseFloat($("margin_right").value)  || 0;
    let mb = parseFloat($("margin_bottom").value) || 0;
    let ml = parseFloat($("margin_left").value)   || 0;
    mt = clamp(mt, 0, ph / 2 - 1); mb = clamp(mb, 0, ph / 2 - 1);
    ml = clamp(ml, 0, pw / 2 - 1); mr = clamp(mr, 0, pw / 2 - 1);

    const innerW = pw - ml - mr;
    const innerH = ph - mt - mb;

    const opts = {
      paperW: pw, paperH: ph,
      marginTop: mt, marginRight: mr, marginBottom: mb, marginLeft: ml,
      innerW: innerW, innerH: innerH,
      bgColor: $("bg_color").value || "#ffffff",
      border: $("border").checked,
      gridType: $("grid_type").value,

      hSpacing: parseFloat($("h_spacing").value) || 10,
      vSpacing: parseFloat($("v_spacing").value) || 10,
      dotSpacing: parseFloat($("dot_spacing").value) || 5,
      dotSize:    parseFloat($("dot_size").value) || 0.6,
      isoSpacing: parseFloat($("iso_spacing").value) || 10,
      hexSize:    parseFloat($("hex_size").value) || 8,
      polarStep:  parseFloat($("polar_step").value) || 10,
      polarRays:  parseInt($("polar_rays").value, 10) || 0,
      musicLineGap:   parseFloat($("music_line_gap").value) || 2.5,
      musicSystemGap: parseFloat($("music_system_gap").value) || 14,
      ruledClass: $("ruled_class").value,
      ruledScale: parseFloat($("ruled_scale").value) || 1,
      logDecadesX: parseInt($("log_decades_x").value, 10) || 3,
      logDecadesY: parseInt($("log_decades_y").value, 10) || 3,

      thickness: clamp(parseFloat($("thickness").value) || 0.25, 0.05, 5),
      color:     $("color").value,
      lineStyle: $("line_style").value,
      emphasize: parseInt($("emphasize").value, 10) || 0,
      separateAxisColors: $("separate_axis_colors").checked,
      colorH: $("color_h").value,
      colorV: $("color_v").value,

      layer2Enabled:   $("layer2_enabled").checked,
      layer2Type:      $("layer2_type").value,
      layer2Spacing:   parseFloat($("layer2_spacing").value) || 20,
      layer2Thickness: parseFloat($("layer2_thickness").value) || 0.4,
      layer2Color:     $("layer2_color").value,

      rotation:       parseFloat($("rotation").value) || 0,
      rotationTarget: (qs('input[name="rotation_target"]:checked') || {}).value || "all",
      curveMode:      qs('input[name="curve_mode"]:checked').value,
      curveAmp:       parseFloat($("curve_amp").value) || 0,
      curveFreq:      parseFloat($("curve_freq").value) || 1,

      rulersEnabled:  $("rulers_enabled").checked,
      rulersUnit:     $("rulers_unit").value,
      rulersPosition: $("rulers_position").value,

      punchType:      $("punch_type").value,

      headerEnabled:  $("header_enabled").checked,
      headerText:     $("header_text").value,
      headerSize:     parseInt($("header_size").value, 10) || 11,
      headerPosition: $("header_position").value,
      headerDate:     $("header_date").checked
    };

    opts.ops = window.GridTypes.build(opts);
    return opts;
  }

  // ── UI-Sichtbarkeit ──────────────────────────────────────────
  function applyTypeVisibility() {
    const t = $("grid_type").value;
    $("type-hint").textContent = TYPE_HINTS[t] || "";
    qsa(".group[data-only]").forEach(g => {
      const allowed = g.getAttribute("data-only").split(",");
      g.hidden = !allowed.includes(t);
    });
    $("custom-size").hidden = ($("paper").value !== "CUSTOM");
    $("axis-colors").hidden = !$("separate_axis_colors").checked;
    $("layer2-controls").hidden = !$("layer2_enabled").checked;
    $("rulers-controls").hidden = !$("rulers_enabled").checked;
    $("header-controls").hidden = !$("header_enabled").checked;
    const sw = $("color_swatch");
    if (sw) sw.style.background = $("color").value;
    const bgsw = $("bg_color_swatch");
    if (bgsw) bgsw.style.background = $("bg_color").value;
  }

  // ── Render ───────────────────────────────────────────────────
  function render() {
    if (renderRaf) cancelAnimationFrame(renderRaf);
    renderRaf = requestAnimationFrame(doRender);
  }
  function doRender() {
    renderRaf = 0;
    const opts = collectOptions();
    lastOpts = opts;

    const stage = qs(".preview-stage");
    const stageW = Math.max(120, stage.clientWidth - 32);
    const stageH = Math.max(120, stage.clientHeight - 32);
    const scale = Math.min(stageW / opts.paperW, stageH / opts.paperH);
    const cw = Math.max(50, Math.round(opts.paperW * scale));
    const ch = Math.max(50, Math.round(opts.paperH * scale));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width  = cw * dpr; canvas.height = ch * dpr;
    // Setze beide Achsen UND aspect-ratio – auch falls CSS ein max-X greifen sollte,
    // bleibt das Verhältnis dank aspect-ratio erhalten.
    canvas.style.width  = cw + "px";
    canvas.style.height = ch + "px";
    canvas.style.aspectRatio = `${opts.paperW} / ${opts.paperH}`;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr * scale, dpr * scale);

    window.RasterExport.drawToCanvas(ctx, opts);

    $("meta_format").textContent = formatLabel(opts);
    $("meta_size").textContent   = `${round(opts.paperW)} × ${round(opts.paperH)} mm`;

    canvas.setAttribute("aria-label",
      `Vorschau: ${TYPE_HINTS[opts.gridType] || "Raster"} ${formatLabel(opts)}, ${round(opts.paperW)} mal ${round(opts.paperH)} Millimeter.`);

    // URL-State (debounced)
    scheduleUrlUpdate();
  }
  function round(v) { return Math.round(v * 10) / 10; }
  function formatLabel(opts) {
    const paperKey = $("paper").value;
    const orient = qs('input[name="orientation"]:checked').value === "portrait" ? "Hochformat" : "Querformat";
    const name = paperKey === "CUSTOM" ? "Frei" : paperKey.replace("LETTER", "Letter").replace("LEGAL", "Legal");
    return `${name} · ${orient}`;
  }

  // ── URL-State ────────────────────────────────────────────────
  let urlRaf = 0;
  function scheduleUrlUpdate() {
    if (urlRaf) return;
    urlRaf = setTimeout(() => {
      urlRaf = 0;
      const params = serializeState(true); // nur Abweichungen vom Default
      const target = params ? "?" + params : window.location.pathname;
      try { history.replaceState(null, "", target); } catch (e) { /* ignorieren */ }
    }, 400);
  }

  function loadFromURL() {
    const params = new URLSearchParams(window.location.search);
    if ([...params.keys()].length === 0) return false;
    applyState(params);
    return true;
  }

  function copyShareLink() {
    const params = serializeState(true);
    const url = window.location.origin + window.location.pathname + (params ? "?" + params : "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => flashTip("Link kopiert"));
    } else {
      prompt("Permalink:", url);
    }
  }
  function flashTip(text) {
    // Kurzer Toast unterhalb der preview-meta
    const meta = qs(".preview-meta");
    if (!meta) return;
    let tip = meta.querySelector(".flash-tip");
    if (!tip) {
      tip = document.createElement("span");
      tip.className = "flash-tip";
      meta.appendChild(tip);
    }
    tip.textContent = text;
    tip.style.opacity = "1";
    clearTimeout(tip._t);
    tip._t = setTimeout(() => { tip.style.opacity = "0"; }, 1800);
  }

  // ── Snapshots / Mehrseitiges PDF ─────────────────────────────
  function loadSnapshots() {
    try { snapshots = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch (e) { snapshots = []; }
    renderSnapList();
  }
  function saveSnapshots() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots)); } catch (e) { /* quota */ }
  }
  function addSnapshot() {
    const state = serializeState(false); // im Snapshot ALLE Werte speichern
    const opts = collectOptions();
    snapshots.push({
      label: `${$("grid_type").value} · ${formatLabel(opts)}`,
      query: state
    });
    saveSnapshots();
    renderSnapList();
    flashTip("Schnappschuss gespeichert");
  }
  function clearSnapshots() {
    snapshots = []; saveSnapshots(); renderSnapList();
  }
  function renderSnapList() {
    const list = $("snap_list");
    if (!list) return;
    list.innerHTML = "";
    snapshots.forEach((s, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${i + 1}. ${escapeHtml(s.label)}</span> <button type="button" class="btn-tiny" data-act="apply" data-i="${i}">laden</button> <button type="button" class="btn-tiny" data-act="del" data-i="${i}" aria-label="Entfernen">×</button>`;
      list.appendChild(li);
    });
    $("btn_pdf_stack").disabled = snapshots.length === 0;
  }
  function escapeHtml(s) { return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

  function exportStack() {
    if (!snapshots.length) return;
    const specs = snapshots.map(s => {
      // Snapshot-Form anwenden, opts zusammenbauen, Form danach wieder herstellen
      const before = serializeState(false);
      applyState(new URLSearchParams(s.query));
      applyTypeVisibility();
      const opts = collectOptions();
      // Restore
      const form = $("controls"); form.reset();
      applyState(new URLSearchParams(before));
      applyTypeVisibility();
      return opts;
    });
    window.RasterExport.pdfMulti(specs, "raster_stapel.pdf");
    render();
  }

  // Canvas-Interaktion entfernt: Vorschau ist nur Anzeige, geändert wird per Form.

  // ── Tastaturkürzel ───────────────────────────────────────────
  function bindHotkeys() {
    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t && typeof t.matches === "function" &&
          t.matches("input, select, textarea, button, summary, [contenteditable]")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "p")     { e.preventDefault(); $("btn_pdf").click(); }
      else if (k === "s") { e.preventDefault(); $("btn_svg").click(); }
      else if (k === "n") { e.preventDefault(); $("btn_png").click(); }
      else if (k === "r") { e.preventDefault(); $("btn_reset").click(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const r = $("rotation");
        const dir = e.key === "ArrowLeft" ? -1 : 1;
        r.value = clamp(parseFloat(r.value) + dir * (e.shiftKey ? 5 : 1), -90, 90);
        $("rotation_out").textContent = r.value + "°";
        render();
      }
    });
  }

  // ── Mobile-Toggle ────────────────────────────────────────────
  function bindMobileToggle() {
    const btn = $("mobile_toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const open = document.body.classList.toggle("controls-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // ── Margin-Verkettung ────────────────────────────────────────
  function bindMarginLink() {
    const ids = ["margin_top","margin_right","margin_bottom","margin_left"];
    ids.forEach(id => {
      $(id).addEventListener("input", (e) => {
        if ($("margin_link").checked) {
          const v = e.target.value;
          ids.forEach(i => { if (i !== id) $(i).value = v; });
        }
      });
    });
  }

  // ── Presets ──────────────────────────────────────────────────
  function bindPresets() {
    $("preset").addEventListener("change", (e) => {
      const key = e.target.value;
      const form = $("controls");
      if (!key) {
        form.reset();
        applyTypeVisibility();
        render();
        return;
      }
      // Erst Form auf HTML-Defaults zurücksetzen, damit Werte aus vorherigen
      // Presets nicht stapeln (z.B. punch_type bleibt sonst beim nächsten Preset bestehen).
      form.reset();
      $("preset").value = key;
      window.RasterPresets.apply(form, key);
      applyTypeVisibility();
      render();
    });
  }

  // ── Sammelbindung ────────────────────────────────────────────
  function bindInputs() {
    const form = $("controls");
    form.addEventListener("input", (e) => {
      if (e.target.id === "rotation") {
        const v = $("rotation").value;
        $("rotation_out").textContent = v + "°";
        $("rotation").setAttribute("aria-valuetext", v + " Grad");
      }
      // Bei manueller Eingabe in irgendein Feld (außer das Preset selbst)
      // den Preset-Dropdown auf "Frei wählbar" zurücksetzen, damit die
      // Anzeige nicht irreführend wird.
      if (e.target.id !== "preset") $("preset").value = "";
      applyTypeVisibility();
      render();
    });
    form.addEventListener("change", (e) => {
      if (e.target.id !== "preset") $("preset").value = "";
      applyTypeVisibility();
      render();
    });
    form.addEventListener("reset", () => {
      requestAnimationFrame(() => {
        $("rotation_out").textContent = "0°";
        applyTypeVisibility();
        render();
      });
    });

    let resizeRaf = 0;
    window.addEventListener("resize", () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(render);
    });
  }

  function bindExports() {
    function currentOpts() { return lastOpts || collectOptions(); }
    function fileBase() { return `raster_${$("grid_type").value}_${$("paper").value.toLowerCase()}`; }
    $("btn_pdf").addEventListener("click",   () => window.RasterExport.pdf(currentOpts(),   fileBase() + ".pdf"));
    $("btn_svg").addEventListener("click",   () => window.RasterExport.svg(currentOpts(),   fileBase() + ".svg"));
    $("btn_png").addEventListener("click",   () => window.RasterExport.png(currentOpts(),   fileBase() + ".png"));
    $("btn_print").addEventListener("click", () => window.RasterExport.print(currentOpts()));
    $("btn_snap_add").addEventListener("click", addSnapshot);
    $("btn_snap_clear").addEventListener("click", clearSnapshots);
    $("btn_pdf_stack").addEventListener("click", exportStack);
    $("btn_share_url").addEventListener("click", copyShareLink);

    // Snapshot-Listenaktionen
    $("snap_list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const i = parseInt(btn.getAttribute("data-i"), 10);
      const act = btn.getAttribute("data-act");
      if (act === "apply") {
        applyState(new URLSearchParams(snapshots[i].query));
        applyTypeVisibility();
        render();
      } else if (act === "del") {
        snapshots.splice(i, 1); saveSnapshots(); renderSnapList();
      }
    });
  }

  // ── Init ─────────────────────────────────────────────────────
  function init() {
    captureDefaults();   // erst HTML-Defaults sichern
    loadFromURL();        // dann URL-State drüberlegen
    applyTypeVisibility();
    bindInputs();
    bindExports();
    bindPresets();
    bindMarginLink();
    bindHotkeys();
    bindMobileToggle();
    loadSnapshots();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
