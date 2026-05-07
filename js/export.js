/* ─────────────────────────────────────────────────────────────
   export.js — PDF/SVG/PNG-Export, Canvas-Renderer, Multi-Page.
   Maße in mm. Hintergrundfarbe, Achsfarben, Beschriftung,
   Lochrand und Kopfzeile werden mitgerendert.
   ───────────────────────────────────────────────────────────── */

(function (root) {
  "use strict";

  // ── Helpers ───────────────────────────────────────────────────
  function shouldRotate(op, target) {
    if (op.layerId === "deco") return false; // Lineal, Lochrand, Header drehen nicht mit
    if (!target || target === "all") return true;
    if (target === "horizontal") return op.axis === "h";
    if (target === "vertical")   return op.axis === "v";
    return false;
  }
  function rotPt(p, cx, cy, sin, cos) {
    const dx = p[0] - cx, dy = p[1] - cy;
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
  }
  function transformedOps(ops, opts) {
    const rot = opts.rotation || 0;
    if (!rot) return ops;
    const target = opts.rotationTarget || "all";
    const cx = opts.innerW / 2, cy = opts.innerH / 2;
    const a = rot * Math.PI / 180;
    const sin = Math.sin(a), cos = Math.cos(a);
    return ops.map(op => {
      if (!shouldRotate(op, target)) return op;
      if (op.type === "line") {
        const A = rotPt([op.x1, op.y1], cx, cy, sin, cos);
        const B = rotPt([op.x2, op.y2], cx, cy, sin, cos);
        return Object.assign({}, op, { x1: A[0], y1: A[1], x2: B[0], y2: B[1] });
      }
      if (op.type === "circle" || op.type === "dot") {
        const C = rotPt([op.cx, op.cy], cx, cy, sin, cos);
        return Object.assign({}, op, { cx: C[0], cy: C[1] });
      }
      if (op.type === "path") {
        return Object.assign({}, op, { d: op.d.map(pt => rotPt(pt, cx, cy, sin, cos)) });
      }
      return op;
    });
  }

  function hexToRgb(hex) {
    let v = (hex || "#000000").toString().replace("#", "");
    if (v.length === 3) v = v.split("").map(c => c + c).join("");
    return {
      r: parseInt(v.substr(0, 2), 16) || 0,
      g: parseInt(v.substr(2, 2), 16) || 0,
      b: parseInt(v.substr(4, 2), 16) || 0
    };
  }

  function dashArrayMm(style, weight) {
    if (style === "dashed") return [Math.max(1, weight * 4), Math.max(0.8, weight * 3)];
    if (style === "dotted") return [Math.max(0.1, weight * 0.6), Math.max(0.6, weight * 2)];
    return null;
  }
  function setPdfDash(pdf, dash) {
    if (typeof pdf.setLineDashPattern === "function") pdf.setLineDashPattern(dash || [], 0);
    else if (typeof pdf.setLineDash === "function")   pdf.setLineDash(dash || [], 0);
  }

  function colorForOp(op, opts) {
    if (op.colorOverride) return op.colorOverride;
    if (op.layerId === "deco") return "#666666";
    if (opts.separateAxisColors) {
      if (op.axis === "h") return opts.colorH || opts.color;
      if (op.axis === "v") return opts.colorV || opts.color;
    }
    return opts.color;
  }

  // Cohen-Sutherland — Linien gegen Rechteck
  function clipLineSeg(x1, y1, x2, y2, xMin, yMin, xMax, yMax) {
    const INSIDE = 0, LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
    function code(x, y) {
      let c = INSIDE;
      if (x < xMin) c |= LEFT; else if (x > xMax) c |= RIGHT;
      if (y < yMin) c |= TOP;  else if (y > yMax) c |= BOTTOM;
      return c;
    }
    let c1 = code(x1, y1), c2 = code(x2, y2);
    let safety = 8;
    while (safety-- > 0) {
      if (!(c1 | c2)) return [x1, y1, x2, y2];
      if (c1 & c2)    return null;
      const cOut = c1 || c2;
      let x = 0, y = 0;
      if (cOut & TOP)         { x = x1 + (x2 - x1) * (yMin - y1) / (y2 - y1); y = yMin; }
      else if (cOut & BOTTOM) { x = x1 + (x2 - x1) * (yMax - y1) / (y2 - y1); y = yMax; }
      else if (cOut & RIGHT)  { y = y1 + (y2 - y1) * (xMax - x1) / (x2 - x1); x = xMax; }
      else                    { y = y1 + (y2 - y1) * (xMin - x1) / (x2 - x1); x = xMin; }
      if (cOut === c1) { x1 = x; y1 = y; c1 = code(x1, y1); }
      else             { x2 = x; y2 = y; c2 = code(x2, y2); }
    }
    return null;
  }

  // Trennt deko-Ops vom Rest und clippt nur die Inhaltsebene
  function clipContentOps(ops, xMin, yMin, xMax, yMax) {
    const out = [];
    for (const op of ops) {
      if (op.layerId === "deco") { out.push(op); continue; } // deco liegt außerhalb, nicht clippen
      if (op.type === "line") {
        const seg = clipLineSeg(op.x1, op.y1, op.x2, op.y2, xMin, yMin, xMax, yMax);
        if (seg) out.push(Object.assign({}, op, { x1: seg[0], y1: seg[1], x2: seg[2], y2: seg[3] }));
      } else if (op.type === "path") {
        if (!op.d || op.d.length < 2) continue;
        let current = [];
        const flush = () => { if (current.length >= 2) out.push(Object.assign({}, op, { d: current })); current = []; };
        for (let i = 1; i < op.d.length; i++) {
          const a = op.d[i - 1], b = op.d[i];
          const seg = clipLineSeg(a[0], a[1], b[0], b[1], xMin, yMin, xMax, yMax);
          if (seg) {
            if (current.length === 0) {
              current.push([seg[0], seg[1]], [seg[2], seg[3]]);
            } else {
              const last = current[current.length - 1];
              if (Math.abs(last[0] - seg[0]) < 1e-6 && Math.abs(last[1] - seg[1]) < 1e-6) current.push([seg[2], seg[3]]);
              else { flush(); current.push([seg[0], seg[1]], [seg[2], seg[3]]); }
            }
          } else flush();
        }
        flush();
      } else if (op.type === "circle") {
        if (op.cx + op.r >= xMin && op.cx - op.r <= xMax && op.cy + op.r >= yMin && op.cy - op.r <= yMax) out.push(op);
      } else if (op.type === "dot") {
        if (op.cx >= xMin && op.cx <= xMax && op.cy >= yMin && op.cy <= yMax) out.push(op);
      } else if (op.type === "text") {
        out.push(op);
      }
    }
    return out;
  }

  function showError(msg) {
    if (root.console && console.error) console.error("Rastergenerator:", msg);
    alert(msg);
  }

  function setLoading(state, text) {
    const ov = document.getElementById("loading_overlay");
    const tx = document.getElementById("loading_text");
    if (!ov) return;
    if (state) {
      if (tx && text) tx.textContent = text;
      ov.hidden = false;
    } else {
      ov.hidden = true;
    }
  }

  // ── PDF (Single Page) ────────────────────────────────────────
  function exportPDF(opts, filename) {
    setLoading(true, "Erzeuge PDF…");
    setTimeout(() => {
      try {
        if (!root.jspdf || !root.jspdf.jsPDF) {
          showError("PDF-Export-Bibliothek ist nicht geladen.");
          return;
        }
        const jsPDF = root.jspdf.jsPDF;
        const pdf = new jsPDF({ unit: "mm", format: [opts.paperW, opts.paperH] });
        renderToPdf(pdf, opts);
        pdf.save(filename || "raster.pdf");
      } catch (e) {
        showError("PDF-Erzeugung fehlgeschlagen: " + e.message);
      } finally {
        setLoading(false);
      }
    }, 30);
  }

  // Multi-Page-PDF
  function exportPDFMulti(specs, filename) {
    if (!specs || !specs.length) { showError("Keine Seiten im Stapel."); return; }
    setLoading(true, "Erzeuge Mehrseiten-PDF…");
    setTimeout(() => {
      try {
        if (!root.jspdf || !root.jspdf.jsPDF) { showError("PDF-Bibliothek fehlt."); return; }
        const jsPDF = root.jspdf.jsPDF;
        const first = specs[0];
        const pdf = new jsPDF({ unit: "mm", format: [first.paperW, first.paperH] });
        renderToPdf(pdf, first);
        for (let i = 1; i < specs.length; i++) {
          const s = specs[i];
          pdf.addPage([s.paperW, s.paperH], s.paperW > s.paperH ? "landscape" : "portrait");
          renderToPdf(pdf, s);
        }
        pdf.save(filename || "raster_mehrseitig.pdf");
      } catch (e) {
        showError("Mehrseiten-PDF fehlgeschlagen: " + e.message);
      } finally {
        setLoading(false);
      }
    }, 30);
  }

  function renderToPdf(pdf, opts) {
    const mt = opts.marginTop, ml = opts.marginLeft;
    const innerW = opts.innerW, innerH = opts.innerH;

    // Hintergrund
    if (opts.bgColor && opts.bgColor.toLowerCase() !== "#ffffff") {
      const bg = hexToRgb(opts.bgColor);
      pdf.setFillColor(bg.r, bg.g, bg.b);
      pdf.rect(0, 0, opts.paperW, opts.paperH, "F");
    }

    // Geometrie
    const rotated = transformedOps(opts.ops, opts);
    const clipped = clipContentOps(rotated, 0, 0, innerW, innerH);

    let lastDashKey = null, lastWidth = -1, lastColor = "";
    function applyStyle(weightFactor, colorHex, lineStyle, weightAbs) {
      const w = weightAbs != null ? weightAbs : Math.max(0.05, opts.thickness * (weightFactor || 1));
      if (w !== lastWidth) { pdf.setLineWidth(w); lastWidth = w; }
      const dash = dashArrayMm(lineStyle || opts.lineStyle, w);
      const key = dash ? dash.join(",") : "solid";
      if (key !== lastDashKey) { setPdfDash(pdf, dash); lastDashKey = key; }
      if (colorHex !== lastColor) {
        const rgb = hexToRgb(colorHex);
        pdf.setDrawColor(rgb.r, rgb.g, rgb.b);
        pdf.setFillColor(rgb.r, rgb.g, rgb.b);
        lastColor = colorHex;
      }
    }

    // Außenrahmen
    if (opts.border) {
      applyStyle(1, opts.color, "solid");
      pdf.rect(ml, mt, innerW, innerH, "S");
    }

    for (const op of clipped) {
      const c = colorForOp(op, opts);
      const ls = (op.layerId === "deco") ? "solid" : opts.lineStyle;
      applyStyle(op.weight || 1, c, ls, op.weightAbs);

      if (op.type === "line") {
        pdf.line(ml + op.x1, mt + op.y1, ml + op.x2, mt + op.y2);
      } else if (op.type === "path") {
        if (!op.d || op.d.length < 2) continue;
        for (let i = 1; i < op.d.length; i++) {
          pdf.line(ml + op.d[i - 1][0], mt + op.d[i - 1][1], ml + op.d[i][0], mt + op.d[i][1]);
        }
      } else if (op.type === "circle") {
        if (op.r > 0) pdf.circle(ml + op.cx, mt + op.cy, op.r, "S");
      } else if (op.type === "dot") {
        if (op.r > 0) pdf.circle(ml + op.cx, mt + op.cy, op.r, "F");
      } else if (op.type === "text") {
        const sizePt = (op.size / 0.3528);
        pdf.setFontSize(sizePt);
        const txtOpts = { align: op.anchor === "end" ? "right" : (op.anchor === "middle" ? "center" : "left"), baseline: op.baseline || "alphabetic" };
        pdf.text(op.text, ml + op.x, mt + op.y, txtOpts);
      }
    }
  }

  // ── SVG ──────────────────────────────────────────────────────
  function exportSVG(opts, filename) {
    const rotated = transformedOps(opts.ops, opts);
    const ops = clipContentOps(rotated, 0, 0, opts.innerW, opts.innerH);
    const ml = opts.marginLeft, mt = opts.marginTop;
    const W = opts.paperW, H = opts.paperH;
    const innerW = opts.innerW, innerH = opts.innerH;
    const bg = opts.bgColor || "#ffffff";

    function dashAttr(weight, lineStyle) {
      const da = dashArrayMm(lineStyle || opts.lineStyle, weight);
      return da ? ` stroke-dasharray="${da.join(' ')}"` : "";
    }
    function sw(weightFactor, abs) { return (abs != null ? abs : opts.thickness * (weightFactor || 1)).toFixed(3); }

    const parts = [];
    parts.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">`);
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${bg}"/>`);
    if (opts.border) {
      parts.push(`<rect x="${ml}" y="${mt}" width="${innerW}" height="${innerH}" fill="none" stroke="${opts.color}" stroke-width="${sw(1)}"/>`);
    }
    parts.push(`<g>`);
    for (const op of ops) {
      const color = colorForOp(op, opts);
      const ls = (op.layerId === "deco") ? "solid" : opts.lineStyle;
      const s = sw(op.weight || 1, op.weightAbs);
      const da = dashAttr(parseFloat(s), ls);
      if (op.type === "line") {
        parts.push(`<line x1="${ml + op.x1}" y1="${mt + op.y1}" x2="${ml + op.x2}" y2="${mt + op.y2}" stroke="${color}" stroke-width="${s}"${da}/>`);
      } else if (op.type === "path") {
        if (!op.d || op.d.length < 2) continue;
        const d = op.d.map((p, i) => (i === 0 ? `M${ml + p[0]} ${mt + p[1]}` : `L${ml + p[0]} ${mt + p[1]}`)).join(" ");
        parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${s}"${da}/>`);
      } else if (op.type === "circle") {
        parts.push(`<circle cx="${ml + op.cx}" cy="${mt + op.cy}" r="${op.r}" fill="none" stroke="${color}" stroke-width="${s}"${da}/>`);
      } else if (op.type === "dot") {
        parts.push(`<circle cx="${ml + op.cx}" cy="${mt + op.cy}" r="${op.r}" fill="${color}"/>`);
      } else if (op.type === "text") {
        const anchor = op.anchor || "start";
        const baseline = op.baseline === "middle" ? "central" : (op.baseline === "alphabetic" ? "alphabetic" : "auto");
        const fz = (op.size).toFixed(2);
        const safe = String(op.text).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
        parts.push(`<text x="${ml + op.x}" y="${mt + op.y}" font-family="Helvetica, Arial, sans-serif" font-size="${fz}" fill="${color}" text-anchor="${anchor}" dominant-baseline="${baseline}">${safe}</text>`);
      }
    }
    parts.push(`</g></svg>`);
    triggerDownload(new Blob([parts.join("\n")], { type: "image/svg+xml;charset=utf-8" }), filename || "raster.svg");
  }

  // ── PNG ──────────────────────────────────────────────────────
  function exportPNG(opts, filename) {
    setLoading(true, "Erzeuge PNG…");
    setTimeout(() => {
      try {
        const DPI = 300, pxPerMm = DPI / 25.4;
        const W = Math.round(opts.paperW * pxPerMm);
        const H = Math.round(opts.paperH * pxPerMm);
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d");
        ctx.fillStyle = opts.bgColor || "#ffffff";
        ctx.fillRect(0, 0, W, H);
        ctx.scale(pxPerMm, pxPerMm);
        drawToCanvas(ctx, opts);
        c.toBlob(function (blob) {
          if (blob) triggerDownload(blob, filename || "raster.png");
          setLoading(false);
        }, "image/png");
      } catch (e) {
        setLoading(false);
        showError("PNG-Erzeugung fehlgeschlagen: " + e.message);
      }
    }, 30);
  }

  // ── Druck ────────────────────────────────────────────────────
  function printRaster(opts) {
    const win = window.open("", "_blank");
    if (!win) return;
    const c = document.createElement("canvas");
    const DPI = 300, pxPerMm = DPI / 25.4;
    c.width  = Math.round(opts.paperW * pxPerMm);
    c.height = Math.round(opts.paperH * pxPerMm);
    const ctx = c.getContext("2d");
    ctx.fillStyle = opts.bgColor || "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.scale(pxPerMm, pxPerMm);
    drawToCanvas(ctx, opts);
    const url = c.toDataURL("image/png");
    win.document.write(`<!doctype html><html><head><title>Raster drucken</title><style>
      @page { size: ${opts.paperW}mm ${opts.paperH}mm; margin: 0; }
      html, body { margin: 0; padding: 0; }
      img { width: ${opts.paperW}mm; height: ${opts.paperH}mm; display: block; }
    </style></head><body><img src="${url}" alt="Raster" onload="window.print();"></body></html>`);
    win.document.close();
  }

  // ── Canvas-Renderer ──────────────────────────────────────────
  function drawToCanvas(ctx, opts) {
    const ml = opts.marginLeft, mt = opts.marginTop;
    const innerW = opts.innerW, innerH = opts.innerH;

    // Hintergrund (wenn nicht weiß)
    if (opts.bgColor && opts.bgColor.toLowerCase() !== "#ffffff") {
      ctx.fillStyle = opts.bgColor;
      ctx.fillRect(0, 0, opts.paperW, opts.paperH);
    }

    const rotated = transformedOps(opts.ops, opts);
    const ops = clipContentOps(rotated, 0, 0, innerW, innerH);

    ctx.lineCap = "butt"; ctx.lineJoin = "miter";

    let lastWidth = -1, lastDashKey = "", lastColor = "";
    function applyStyle(weightFactor, colorHex, lineStyle, weightAbs) {
      const w = weightAbs != null ? weightAbs : Math.max(0.02, opts.thickness * (weightFactor || 1));
      if (w !== lastWidth) { ctx.lineWidth = w; lastWidth = w; }
      const dash = dashArrayMm(lineStyle || opts.lineStyle, w);
      const key = dash ? dash.join(",") : "solid";
      if (key !== lastDashKey) { ctx.setLineDash(dash || []); lastDashKey = key; }
      if (colorHex !== lastColor) {
        ctx.strokeStyle = colorHex; ctx.fillStyle = colorHex; lastColor = colorHex;
      }
    }

    if (opts.border) {
      applyStyle(1, opts.color, "solid");
      ctx.strokeRect(ml, mt, innerW, innerH);
    }

    for (const op of ops) {
      const c = colorForOp(op, opts);
      const ls = (op.layerId === "deco") ? "solid" : opts.lineStyle;
      applyStyle(op.weight || 1, c, ls, op.weightAbs);
      if (op.type === "line") {
        ctx.beginPath();
        ctx.moveTo(ml + op.x1, mt + op.y1);
        ctx.lineTo(ml + op.x2, mt + op.y2);
        ctx.stroke();
      } else if (op.type === "path") {
        if (!op.d || op.d.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(ml + op.d[0][0], mt + op.d[0][1]);
        for (let i = 1; i < op.d.length; i++) ctx.lineTo(ml + op.d[i][0], mt + op.d[i][1]);
        ctx.stroke();
      } else if (op.type === "circle") {
        if (op.r <= 0) continue;
        ctx.beginPath(); ctx.arc(ml + op.cx, mt + op.cy, op.r, 0, Math.PI * 2); ctx.stroke();
      } else if (op.type === "dot") {
        if (op.r <= 0) continue;
        ctx.beginPath(); ctx.arc(ml + op.cx, mt + op.cy, op.r, 0, Math.PI * 2); ctx.fill();
      } else if (op.type === "text") {
        ctx.font = `${op.size.toFixed(2)}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = op.anchor === "end" ? "right" : (op.anchor === "middle" ? "center" : "left");
        ctx.textBaseline = op.baseline === "middle" ? "middle" : "alphabetic";
        ctx.fillText(op.text, ml + op.x, mt + op.y);
      }
    }
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 0);
  }

  root.RasterExport = {
    pdf: exportPDF,
    pdfMulti: exportPDFMulti,
    svg: exportSVG,
    png: exportPNG,
    print: printRaster,
    drawToCanvas: drawToCanvas
  };
})(window);
