/* ─────────────────────────────────────────────────────────────
   grid-types.js — Geometrie-Erzeugung in mm.

   Operationstypen:
     { type: "line",   x1, y1, x2, y2,  axis, weight?, colorOverride?, layerId? }
     { type: "path",   d: [[x,y], ...], axis, weight?, ... }
     { type: "circle", cx, cy, r,       axis, weight?, ... }
     { type: "dot",    cx, cy, r,       axis, weight?, ... }
     { type: "text",   x, y, text, size, anchor, baseline, colorOverride? }

   layerId:
     "main"      Hauptraster
     "secondary" Sekundärraster
     "deco"      Lineal/Lochrand/Kopfzeile
   ───────────────────────────────────────────────────────────── */

(function (root) {
  "use strict";

  function bounds(opts) {
    const w = opts.innerW, h = opts.innerH;
    const cx = w / 2, cy = h / 2;
    const D = Math.hypot(w, h);
    return { x0: cx - D/2, x1: cx + D/2, y0: cy - D/2, y1: cy + D/2, cx: cx, cy: cy, D: D };
  }

  function* stepBothWays(start, step, lo, hi) {
    if (step <= 0) return;
    let p = start;
    while (p <= hi + 1e-9) { yield p; p += step; }
    p = start - step;
    while (p >= lo - 1e-9) { yield p; p -= step; }
  }

  function emphasizeWeight(idx, every) {
    if (!every || every < 2) return 1;
    return (Math.abs(idx) % every === 0) ? 1.8 : 1;
  }

  function curvedH(y, b, opts) {
    const mode = opts.curveMode, amp = opts.curveAmp, freq = opts.curveFreq;
    if (mode === "none" || amp <= 0) {
      return { type: "line", x1: b.x0, y1: y, x2: b.x1, y2: y };
    }
    const w = b.x1 - b.x0, period = opts.innerW / Math.max(0.0001, freq);
    const steps = Math.max(40, Math.round(w / 2));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = b.x0 + t * w;
      let yy = y;
      if (mode === "wave")     yy = y + Math.sin((x / period) * 2 * Math.PI) * amp;
      else if (mode === "arc") yy = y + Math.sin(Math.max(0, Math.min(1, x / opts.innerW)) * Math.PI) * amp;
      pts.push([x, yy]);
    }
    return { type: "path", d: pts };
  }

  function curvedV(x, b, opts) {
    const mode = opts.curveMode, amp = opts.curveAmp, freq = opts.curveFreq;
    if (mode === "none" || amp <= 0) {
      return { type: "line", x1: x, y1: b.y0, x2: x, y2: b.y1 };
    }
    const h = b.y1 - b.y0, period = opts.innerH / Math.max(0.0001, freq);
    const steps = Math.max(40, Math.round(h / 2));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, y = b.y0 + t * h;
      let xx = x;
      if (mode === "wave")     xx = x + Math.sin((y / period) * 2 * Math.PI) * amp;
      else if (mode === "arc") xx = x + Math.sin(Math.max(0, Math.min(1, y / opts.innerH)) * Math.PI) * amp;
      pts.push([xx, y]);
    }
    return { type: "path", d: pts };
  }

  // ── Hauptraster pro Typ ───────────────────────────────────────
  function gridLines(opts) {
    const ops = [], b = bounds(opts);
    const hSp = Math.max(0.1, opts.hSpacing);
    const vSp = Math.max(0.1, opts.vSpacing);
    const em  = Math.max(0, parseInt(opts.emphasize, 10) || 0);

    for (const y of stepBothWays(0, hSp, b.y0, b.y1)) {
      const op = curvedH(y, b, opts);
      op.axis = "h"; op.weight = emphasizeWeight(Math.round(y / hSp), em);
      ops.push(op);
    }
    for (const x of stepBothWays(0, vSp, b.x0, b.x1)) {
      const op = curvedV(x, b, opts);
      op.axis = "v"; op.weight = emphasizeWeight(Math.round(x / vSp), em);
      ops.push(op);
    }
    return ops;
  }
  function gridSquares(opts) { return gridLines(opts); }

  function gridDots(opts) {
    const ops = [], b = bounds(opts);
    const sp = Math.max(0.5, opts.dotSpacing);
    const r  = Math.max(0.05, opts.dotSize / 2);
    for (const y of stepBothWays(0, sp, b.y0, b.y1)) {
      for (const x of stepBothWays(0, sp, b.x0, b.x1)) {
        ops.push({ type: "dot", cx: x, cy: y, r: r, axis: "other" });
      }
    }
    return ops;
  }

  function gridMm(opts) {
    const ops = [], b = bounds(opts);
    const draw = (step, weight) => {
      for (const y of stepBothWays(0, step, b.y0, b.y1))
        ops.push({ type: "line", x1: b.x0, y1: y, x2: b.x1, y2: y, axis: "h", weight: weight });
      for (const x of stepBothWays(0, step, b.x0, b.x1))
        ops.push({ type: "line", x1: x, y1: b.y0, x2: x, y2: b.y1, axis: "v", weight: weight });
    };
    draw(1, 0.4); draw(5, 0.8); draw(10, 1.6);
    return ops;
  }

  function gridIso(opts) {
    const ops = [], b = bounds(opts);
    const sp = Math.max(1, opts.isoSpacing);
    const tan30 = Math.tan(Math.PI / 6);
    const dy = sp / Math.cos(Math.PI / 6);

    for (const x of stepBothWays(0, sp, b.x0, b.x1))
      ops.push({ type: "line", x1: x, y1: b.y0, x2: x, y2: b.y1, axis: "v" });

    const cMin = b.y0 - tan30 * b.x1, cMax = b.y1 - tan30 * b.x0;
    for (let c = Math.floor(cMin / dy) * dy; c <= cMax + 1e-9; c += dy)
      ops.push({ type: "line", x1: b.x0, y1: tan30 * b.x0 + c, x2: b.x1, y2: tan30 * b.x1 + c, axis: "other" });

    const cMin2 = b.y0 + tan30 * b.x0, cMax2 = b.y1 + tan30 * b.x1;
    for (let c = Math.floor(cMin2 / dy) * dy; c <= cMax2 + 1e-9; c += dy)
      ops.push({ type: "line", x1: b.x0, y1: -tan30 * b.x0 + c, x2: b.x1, y2: -tan30 * b.x1 + c, axis: "other" });

    return ops;
  }

  function gridHex(opts) {
    const ops = [], b = bounds(opts);
    const r = Math.max(2, opts.hexSize);
    const hexW = r * Math.sqrt(3), hexH = 2 * r;
    const colStep = hexW, rowStep = hexH * 0.75;
    const yStart = Math.floor(b.y0 / rowStep) * rowStep;
    const baseRowIdx = Math.round(yStart / rowStep);
    let rowIdx = baseRowIdx;
    for (let cy = yStart; cy <= b.y1 + r; cy += rowStep, rowIdx++) {
      const offset = (((rowIdx % 2) + 2) % 2) * (hexW / 2);
      const xStart = Math.floor((b.x0 - offset) / colStep) * colStep + offset;
      for (let cx = xStart; cx <= b.x1 + hexW; cx += colStep) {
        for (let i = 0; i < 6; i++) {
          const a1 = (Math.PI / 180) * (60 * i - 90);
          const a2 = (Math.PI / 180) * (60 * (i + 1) - 90);
          ops.push({
            type: "line", axis: "other",
            x1: cx + r * Math.cos(a1), y1: cy + r * Math.sin(a1),
            x2: cx + r * Math.cos(a2), y2: cy + r * Math.sin(a2)
          });
        }
      }
    }
    return ops;
  }

  function gridPolar(opts) {
    const ops = [], b = bounds(opts);
    const cx = opts.innerW / 2, cy = opts.innerH / 2;
    const maxR = b.D / 2;
    const step = Math.max(1, opts.polarStep);
    const rays = Math.max(0, parseInt(opts.polarRays, 10) || 0);
    for (let r = step; r <= maxR; r += step)
      ops.push({ type: "circle", cx: cx, cy: cy, r: r, axis: "other" });
    if (rays > 0) {
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        ops.push({ type: "line", x1: cx, y1: cy, x2: cx + Math.cos(a) * maxR, y2: cy + Math.sin(a) * maxR, axis: "other" });
      }
    }
    return ops;
  }

  function gridMusic(opts) {
    const ops = [], b = bounds(opts);
    const lineGap = Math.max(1, opts.musicLineGap);
    const sysGap  = Math.max(2, opts.musicSystemGap);
    const sysHeight = lineGap * 4;
    const cycle = sysHeight + sysGap;
    let yBase = Math.floor(b.y0 / cycle) * cycle;
    for (; yBase <= b.y1 + 1e-9; yBase += cycle) {
      for (let i = 0; i < 5; i++) {
        const yy = yBase + i * lineGap;
        if (yy < b.y0 - 1e-9 || yy > b.y1 + 1e-9) continue;
        const op = curvedH(yy, b, opts); op.axis = "h"; ops.push(op);
      }
    }
    return ops;
  }

  function gridRuled(opts) {
    const ops = [], b = bounds(opts);
    const cls = parseInt(opts.ruledClass, 10);
    const scale = Math.max(0.5, parseFloat(opts.ruledScale) || 1);
    let groupHeights, gapBetween;
    if (cls === 1)      { groupHeights = [4, 4, 4];     gapBetween = 4; }
    else if (cls === 2) { groupHeights = [3, 3, 3];     gapBetween = 3; }
    else if (cls === 3) { groupHeights = [2.5,2.5,2.5]; gapBetween = 2.5; }
    else                { groupHeights = [9];           gapBetween = 0; }
    groupHeights = groupHeights.map(v => v * scale);
    gapBetween *= scale;
    const cycle = groupHeights.reduce((a, c) => a + c, 0) + gapBetween;
    let y = Math.floor(b.y0 / cycle) * cycle;
    for (; y <= b.y1 + 1e-9; y += cycle) {
      let cur = y;
      addLineH(ops, cur, b, opts, 1.4); cur += groupHeights[0];
      if (groupHeights.length === 3) {
        addLineH(ops, cur, b, opts, 0.9); cur += groupHeights[1];
        addLineH(ops, cur, b, opts, 1.4); cur += groupHeights[2];
        addLineH(ops, cur, b, opts, 1.0);
      }
    }
    return ops;
  }
  function addLineH(ops, y, b, opts, weight) {
    if (y < b.y0 - 1e-9 || y > b.y1 + 1e-9) return;
    const op = curvedH(y, b, opts); op.axis = "h"; op.weight = weight; ops.push(op);
  }

  function gridLog(opts) {
    const ops = [], b = bounds(opts);
    const w = opts.innerW, h = opts.innerH;
    const decX = Math.max(1, parseInt(opts.logDecadesX, 10) || 1);
    const decY = Math.max(1, parseInt(opts.logDecadesY, 10) || 1);
    for (let d = 0; d < decX; d++) {
      for (let n = 1; n <= 9; n++) {
        const t = (d + Math.log10(n)) / decX, x = t * w;
        const wt = (n === 1) ? 1.6 : (n === 5 ? 1.0 : 0.5);
        ops.push({ type: "line", x1: x, y1: b.y0, x2: x, y2: b.y1, axis: "v", weight: wt });
      }
    }
    ops.push({ type: "line", x1: w, y1: b.y0, x2: w, y2: b.y1, axis: "v", weight: 1.6 });
    for (let d = 0; d < decY; d++) {
      for (let n = 1; n <= 9; n++) {
        const t = (d + Math.log10(n)) / decY, y = h - t * h;
        const wt = (n === 1) ? 1.6 : (n === 5 ? 1.0 : 0.5);
        ops.push({ type: "line", x1: b.x0, y1: y, x2: b.x1, y2: y, axis: "h", weight: wt });
      }
    }
    ops.push({ type: "line", x1: b.x0, y1: 0, x2: b.x1, y2: 0, axis: "h", weight: 1.6 });
    return ops;
  }

  function buildSingleType(opts) {
    switch (opts.gridType) {
      case "lines":   return gridLines(opts);
      case "squares": return gridSquares(opts);
      case "dots":    return gridDots(opts);
      case "mm":      return gridMm(opts);
      case "iso":     return gridIso(opts);
      case "hex":     return gridHex(opts);
      case "polar":   return gridPolar(opts);
      case "music":   return gridMusic(opts);
      case "ruled":   return gridRuled(opts);
      case "log":     return gridLog(opts);
      default:        return [];
    }
  }

  // ── Sekundärraster ───────────────────────────────────────────
  function buildSecondary(opts) {
    if (!opts.layer2Enabled) return [];
    const layerOpts = Object.assign({}, opts, {
      gridType: opts.layer2Type,
      hSpacing: opts.layer2Spacing,
      vSpacing: opts.layer2Spacing,
      dotSpacing: opts.layer2Spacing,
      dotSize:  Math.max(0.3, opts.layer2Thickness * 1.5),
      thickness: opts.layer2Thickness,
      emphasize: 0,
      curveMode: "none"
    });
    const ops = buildSingleType(layerOpts);
    for (const op of ops) {
      op.layerId = "secondary";
      op.colorOverride = opts.layer2Color;
      op.weightAbs = opts.layer2Thickness;
    }
    return ops;
  }

  // ── Beschriftung / Lineal ────────────────────────────────────
  function buildRulers(opts) {
    if (!opts.rulersEnabled) return [];
    const ops = [];
    const unit = opts.rulersUnit;
    const tickMajor = unit === "inch" ? 25.4 : 10;
    const tickMinor = unit === "mm" ? 1 : (unit === "cm" ? 2 : 25.4 / 8);
    const labelSize = 2.5;
    const tickLenMajor = 3, tickLenMinor = 1.5;
    const labelOffset = 1;

    function pos(side) {
      return opts.rulersPosition === "all" || opts.rulersPosition === side ||
             (opts.rulersPosition === "both" && (side === "left" || side === "top"));
    }
    function unitLabel(mm) {
      if (unit === "inch") return (mm / 25.4).toFixed(0);
      if (unit === "cm")   return (mm / 10).toFixed(0);
      return mm.toFixed(0);
    }
    function tick(x1, y1, x2, y2) {
      ops.push({ type: "line", x1: x1, y1: y1, x2: x2, y2: y2, axis: "deco", weight: 1, layerId: "deco", colorOverride: "#444444" });
    }
    function label(x, y, text, anchor) {
      ops.push({ type: "text", x: x, y: y, text: text, size: labelSize, anchor: anchor || "middle", baseline: "middle", layerId: "deco", colorOverride: "#444444" });
    }

    // Lineale liegen INNEN am Rand des Innenbereichs, Ticks zeigen nach innen.
    // Damit sind sie auch sichtbar wenn margin=0.

    // Links: Achse bei x=0, Ticks zeigen nach rechts in den Innenbereich
    if (pos("left")) {
      tick(0, 0, 0, opts.innerH);
      for (let mm = 0; mm <= opts.innerH + 1e-6; mm += tickMinor) {
        const isMaj = Math.abs(mm % tickMajor) < 1e-6;
        const len = isMaj ? tickLenMajor : tickLenMinor;
        tick(0, mm, len, mm);
        if (isMaj && mm > 0) label(len + labelOffset, mm, unitLabel(mm), "start");
      }
    }
    // Oben: Achse bei y=0, Ticks zeigen nach unten
    if (pos("top")) {
      tick(0, 0, opts.innerW, 0);
      for (let mm = 0; mm <= opts.innerW + 1e-6; mm += tickMinor) {
        const isMaj = Math.abs(mm % tickMajor) < 1e-6;
        const len = isMaj ? tickLenMajor : tickLenMinor;
        tick(mm, 0, mm, len);
        if (isMaj && mm > 0) label(mm, len + labelOffset + labelSize / 2, unitLabel(mm), "middle");
      }
    }
    // Rechts: Achse am rechten Rand, Ticks zeigen nach links in den Innenbereich
    if (pos("right")) {
      tick(opts.innerW, 0, opts.innerW, opts.innerH);
      for (let mm = 0; mm <= opts.innerH + 1e-6; mm += tickMinor) {
        const isMaj = Math.abs(mm % tickMajor) < 1e-6;
        const len = isMaj ? tickLenMajor : tickLenMinor;
        tick(opts.innerW - len, mm, opts.innerW, mm);
        if (isMaj && mm > 0) label(opts.innerW - len - labelOffset, mm, unitLabel(mm), "end");
      }
    }
    // Unten: Achse am unteren Rand, Ticks zeigen nach oben
    if (pos("bottom")) {
      tick(0, opts.innerH, opts.innerW, opts.innerH);
      for (let mm = 0; mm <= opts.innerW + 1e-6; mm += tickMinor) {
        const isMaj = Math.abs(mm % tickMajor) < 1e-6;
        const len = isMaj ? tickLenMajor : tickLenMinor;
        tick(mm, opts.innerH - len, mm, opts.innerH);
        if (isMaj && mm > 0) label(mm, opts.innerH - len - labelOffset - labelSize / 2, unitLabel(mm), "middle");
      }
    }
    return ops;
  }

  // ── Lochrand ─────────────────────────────────────────────────
  function buildPunchHoles(opts) {
    if (!opts.punchType || opts.punchType === "none") return [];
    const ops = [];
    // Wenn der linke Rand groß genug ist, Löcher in den Heftrand setzen
    // (Standard DIN: ~8–12 mm vom Papierrand). Sonst Fallback in den Innenbereich.
    // op.cx wird im Renderer mit marginLeft addiert → x_paper = ml + op.cx.
    // Für Position 8 mm vom Papierrand: op.cx = -ml + 8 = 8 - ml (negativ wenn ml>8).
    const ml = opts.marginLeft || 0;
    let fromLeft;
    if (ml >= 6) {
      // Mittig im Margin, max 8 mm vom Papierrand
      const offsetFromPaperEdge = Math.min(ml / 2, 8);
      fromLeft = -ml + offsetFromPaperEdge;
    } else {
      fromLeft = 8; // Im Innenbereich
    }
    const r = 3;

    let yPositions = [];
    if (opts.punchType === "2hole") {
      const center = opts.innerH / 2;
      yPositions = [center - 40, center + 40];
    } else if (opts.punchType === "4hole") {
      const center = opts.innerH / 2;
      yPositions = [center - 120, center - 40, center + 40, center + 120];
    } else if (opts.punchType === "spiral") {
      const step = 6;
      for (let y = 6; y <= opts.innerH - 6; y += step) yPositions.push(y);
    }

    // Nur Positionen behalten, die innerhalb des Papiers liegen
    yPositions = yPositions.filter(y => y >= 4 && y <= opts.innerH - 4);

    const punchR = (opts.punchType === "spiral") ? 1.2 : r;
    for (const y of yPositions) {
      ops.push({
        type: "circle", cx: fromLeft, cy: y, r: punchR,
        axis: "deco", weight: 0.8, layerId: "deco", colorOverride: "#888888"
      });
      // Marker-Kreuz im Loch
      ops.push({ type: "line", x1: fromLeft - 1.5, y1: y, x2: fromLeft + 1.5, y2: y, axis: "deco", weight: 0.4, layerId: "deco", colorOverride: "#888888" });
      ops.push({ type: "line", x1: fromLeft, y1: y - 1.5, x2: fromLeft, y2: y + 1.5, axis: "deco", weight: 0.4, layerId: "deco", colorOverride: "#888888" });
    }
    return ops;
  }

  // ── Kopfzeile ────────────────────────────────────────────────
  function buildHeader(opts) {
    if (!opts.headerEnabled) return [];
    const ops = [];
    const text = (opts.headerText || "").trim();
    if (!text && !opts.headerDate) return [];

    const sizePt = Math.max(6, parseInt(opts.headerSize, 10) || 11);
    const sizeMm = sizePt * 0.3528;

    // Header IM Innenbereich, am oberen oder unteren Rand → immer sichtbar
    const padH = 3;            // horizontaler Innenabstand
    const yTop = sizeMm + 1;   // baseline ~1 mm vom oberen Rand entfernt
    const yBot = opts.innerH - 1;

    let x, y, anchor;
    switch (opts.headerPosition) {
      case "top-left":      x = padH;                 y = yTop; anchor = "start";  break;
      case "top-right":     x = opts.innerW - padH;   y = yTop; anchor = "end";    break;
      case "bottom-left":   x = padH;                 y = yBot; anchor = "start";  break;
      case "bottom-center": x = opts.innerW / 2;      y = yBot; anchor = "middle"; break;
      case "bottom-right":  x = opts.innerW - padH;   y = yBot; anchor = "end";    break;
      case "top-center":
      default:              x = opts.innerW / 2;      y = yTop; anchor = "middle"; break;
    }

    if (text) {
      ops.push({
        type: "text", x: x, y: y, text: text, size: sizeMm,
        anchor: anchor, baseline: "alphabetic", layerId: "deco",
        colorOverride: "#1a1a1a"
      });
    }

    if (opts.headerDate) {
      const d = new Date();
      const dateStr = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      const isTop = opts.headerPosition.startsWith("top");
      const dy = isTop ? yTop : yBot;
      ops.push({
        type: "text", x: opts.innerW - padH, y: dy, text: dateStr, size: sizeMm,
        anchor: "end", baseline: "alphabetic", layerId: "deco",
        colorOverride: "#1a1a1a"
      });
    }
    return ops;
  }

  // ── Einstiegspunkt ───────────────────────────────────────────
  function build(opts) {
    const main = buildSingleType(opts);
    for (const op of main) op.layerId = "main";

    const sec = buildSecondary(opts);
    const rul = buildRulers(opts);
    const pch = buildPunchHoles(opts);
    const hdr = buildHeader(opts);

    // Reihenfolge: Sekundär (unten) → Haupt → Deko (oben)
    return sec.concat(main).concat(rul).concat(pch).concat(hdr);
  }

  root.GridTypes = { build: build };
})(window);
