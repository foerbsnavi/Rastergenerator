<?php
$pageTitle = null;
$pageDescription = 'Rastergenerator: erstelle Linien-, Punkt-, Karo-, Millimeter-, Isometrie-, Hexagonal-, Polar-, Noten-, Schreibhilfe- und Log-Raster in jedem DIN-Format. Drehung, Krümmung, Farbe, Lineal, Lochrand und Kopfzeile frei wählbar. Export als PDF, SVG, PNG.';
$rootPath = '';
include '_inc/head.php';
?>
<main id="main" class="layout">

  <h1 class="sr-only">Rastergenerator — Raster als PDF, SVG und PNG erstellen</h1>

  <button type="button" id="mobile_toggle" class="mobile-toggle" aria-expanded="false" aria-controls="controls">
    <span aria-hidden="true">≡</span> <span>Einstellungen</span>
  </button>

  <form id="controls" class="controls" aria-label="Raster-Einstellungen">

    <div class="preset-bar">
      <label for="preset" class="preset-label">Vorlage</label>
      <select id="preset" name="preset">
        <option value="">— Frei wählen —</option>
        <option value="mm_a4">Millimeterpapier A4</option>
        <option value="bullet_a5">Bullet Journal A5</option>
        <option value="arch_a3_iso">Architektur A3 isometrisch</option>
        <option value="music_a4">Notenheft A4 quer</option>
        <option value="ruled_class2">Schreibheft Klasse 2</option>
        <option value="sketch_a5">Skizzenpapier A5 (5 mm)</option>
        <option value="karo_5_a4">Karo 5 mm A4</option>
        <option value="log_a4">Logarithmenpapier A4</option>
        <option value="hex_rpg_a4">Hex-Karte A4 (RPG)</option>
        <option value="polar_a4">Polarkoordinaten A4</option>
        <option value="punch_a4">Linienpapier mit Lochrand</option>
        <option value="engineering">Engineering A3 (Achsfarbe)</option>
      </select>
    </div>

    <details class="panel">
      <summary>Format</summary>
      <div class="panel-body">
        <div class="field">
          <label for="paper">Papierformat</label>
          <select id="paper" name="paper">
            <optgroup label="DIN A">
              <option value="A0">A0 (841 × 1189 mm)</option>
              <option value="A1">A1 (594 × 841 mm)</option>
              <option value="A2">A2 (420 × 594 mm)</option>
              <option value="A3">A3 (297 × 420 mm)</option>
              <option value="A4" selected>A4 (210 × 297 mm)</option>
              <option value="A5">A5 (148 × 210 mm)</option>
              <option value="A6">A6 (105 × 148 mm)</option>
              <option value="A7">A7 (74 × 105 mm)</option>
            </optgroup>
            <optgroup label="DIN B">
              <option value="B4">B4 (250 × 353 mm)</option>
              <option value="B5">B5 (176 × 250 mm)</option>
            </optgroup>
            <optgroup label="US">
              <option value="LETTER">US Letter (216 × 279 mm)</option>
              <option value="LEGAL">US Legal (216 × 356 mm)</option>
            </optgroup>
            <option value="CUSTOM">Frei…</option>
          </select>
        </div>

        <div class="field-row" id="custom-size" hidden>
          <div class="field">
            <label for="custom_w">Breite (mm)</label>
            <input type="number" id="custom_w" min="10" max="2000" step="1" value="210">
          </div>
          <div class="field">
            <label for="custom_h">Höhe (mm)</label>
            <input type="number" id="custom_h" min="10" max="2000" step="1" value="297">
          </div>
        </div>

        <fieldset class="field-row segmented">
          <legend>Ausrichtung</legend>
          <label><input type="radio" name="orientation" value="portrait" checked> Hochformat</label>
          <label><input type="radio" name="orientation" value="landscape"> Querformat</label>
        </fieldset>

        <fieldset class="field margins">
          <legend>Ränder (mm)</legend>
          <div class="margin-grid">
            <div class="field"><label for="margin_top">oben</label><input type="number" id="margin_top" min="0" max="200" step="1" value="0"></div>
            <div class="field"><label for="margin_right">rechts</label><input type="number" id="margin_right" min="0" max="200" step="1" value="0"></div>
            <div class="field"><label for="margin_bottom">unten</label><input type="number" id="margin_bottom" min="0" max="200" step="1" value="0"></div>
            <div class="field"><label for="margin_left">links</label><input type="number" id="margin_left" min="0" max="200" step="1" value="0"></div>
          </div>
          <label class="check"><input type="checkbox" id="margin_link" checked> Alle Ränder verknüpfen</label>
        </fieldset>

        <div class="field">
          <label for="bg_color">Hintergrundfarbe</label>
          <div class="color-row">
            <input type="color" id="bg_color" value="#ffffff">
            <span class="color-swatch" id="bg_color_swatch" aria-hidden="true"></span>
          </div>
        </div>

        <label class="check"><input type="checkbox" id="border"> Außenrahmen zeichnen</label>
      </div>
    </details>

    <details class="panel">
      <summary>Rastertyp</summary>
      <div class="panel-body">
        <div class="field">
          <label for="grid_type">Typ</label>
          <select id="grid_type" name="grid_type">
            <option value="lines" selected>Linienraster</option>
            <option value="dots">Punktraster</option>
            <option value="squares">Karo</option>
            <option value="mm">Millimeterpapier</option>
            <option value="iso">Isometrisch (60°)</option>
            <option value="hex">Hexagonal</option>
            <option value="polar">Polar / Radial</option>
            <option value="music">Notenlinien</option>
            <option value="ruled">Schreibhilfe (Lineatur)</option>
            <option value="log">Logarithmisch</option>
          </select>
        </div>
        <div class="hint" id="type-hint" aria-live="polite"></div>
      </div>
    </details>

    <details class="panel">
      <summary>Linien</summary>
      <div class="panel-body">

        <div class="group" data-only="lines,squares,mm,music,ruled,log">
          <div class="field-row">
            <div class="field">
              <label for="h_spacing">Horizontalabstand (mm)</label>
              <input type="number" id="h_spacing" min="0.5" max="200" step="0.1" value="10">
            </div>
            <div class="field">
              <label for="v_spacing">Vertikalabstand (mm)</label>
              <input type="number" id="v_spacing" min="0.5" max="200" step="0.1" value="10">
            </div>
          </div>
        </div>

        <div class="group" data-only="dots">
          <div class="field-row">
            <div class="field">
              <label for="dot_spacing">Punktabstand (mm)</label>
              <input type="number" id="dot_spacing" min="1" max="100" step="0.1" value="5">
            </div>
            <div class="field">
              <label for="dot_size">Punktgröße (mm)</label>
              <input type="number" id="dot_size" min="0.1" max="10" step="0.1" value="0.6">
            </div>
          </div>
        </div>

        <div class="group" data-only="iso">
          <div class="field">
            <label for="iso_spacing">Linienabstand (mm)</label>
            <input type="number" id="iso_spacing" min="1" max="100" step="0.5" value="10">
          </div>
        </div>

        <div class="group" data-only="hex">
          <div class="field">
            <label for="hex_size">Wabengröße (mm, Mitte zu Ecke)</label>
            <input type="number" id="hex_size" min="2" max="100" step="0.5" value="8">
          </div>
        </div>

        <div class="group" data-only="polar">
          <div class="field-row">
            <div class="field">
              <label for="polar_step">Ringabstand (mm)</label>
              <input type="number" id="polar_step" min="1" max="100" step="0.5" value="10">
            </div>
            <div class="field">
              <label for="polar_rays">Strahlen (Anzahl)</label>
              <input type="number" id="polar_rays" min="0" max="360" step="1" value="24">
            </div>
          </div>
        </div>

        <div class="group" data-only="music">
          <div class="field-row">
            <div class="field">
              <label for="music_line_gap">Linienabstand (mm)</label>
              <input type="number" id="music_line_gap" min="1" max="20" step="0.5" value="2.5">
            </div>
            <div class="field">
              <label for="music_system_gap">Systemabstand (mm)</label>
              <input type="number" id="music_system_gap" min="2" max="50" step="0.5" value="14">
            </div>
          </div>
        </div>

        <div class="group" data-only="ruled">
          <div class="field-row">
            <div class="field">
              <label for="ruled_class">Lineatur</label>
              <select id="ruled_class">
                <option value="1">Klasse 1</option>
                <option value="2" selected>Klasse 2</option>
                <option value="3">Klasse 3</option>
                <option value="4">Klasse 4 / einfache Linie</option>
              </select>
            </div>
            <div class="field">
              <label for="ruled_scale">Skalierung</label>
              <input type="number" id="ruled_scale" min="0.5" max="3" step="0.1" value="1">
            </div>
          </div>
        </div>

        <div class="group" data-only="log">
          <div class="field-row">
            <div class="field">
              <label for="log_decades_x">Dekaden horizontal</label>
              <input type="number" id="log_decades_x" min="1" max="6" step="1" value="3">
            </div>
            <div class="field">
              <label for="log_decades_y">Dekaden vertikal</label>
              <input type="number" id="log_decades_y" min="1" max="6" step="1" value="3">
            </div>
          </div>
        </div>

        <hr class="sep">

        <div class="field-row">
          <div class="field">
            <label for="thickness">Strichstärke (mm)</label>
            <input type="number" id="thickness" min="0.05" max="5" step="0.05" value="0.25">
          </div>
          <div class="field">
            <label for="color">Linienfarbe</label>
            <div class="color-row">
              <input type="color" id="color" value="#1a1a1a">
              <span class="color-swatch" id="color_swatch" aria-hidden="true"></span>
            </div>
          </div>
        </div>

        <label class="check"><input type="checkbox" id="separate_axis_colors"> Achsen-Farben getrennt einstellen</label>

        <div class="field-row" id="axis-colors" hidden>
          <div class="field">
            <label for="color_h">Farbe horizontal</label>
            <input type="color" id="color_h" value="#cc3333">
          </div>
          <div class="field">
            <label for="color_v">Farbe vertikal</label>
            <input type="color" id="color_v" value="#1a1a1a">
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="line_style">Linienart</label>
            <select id="line_style">
              <option value="solid" selected>durchgezogen</option>
              <option value="dashed">gestrichelt</option>
              <option value="dotted">gepunktet</option>
            </select>
          </div>
          <div class="field">
            <label for="emphasize">Jede n-te Linie betonen</label>
            <input type="number" id="emphasize" min="0" max="100" step="1" value="0">
          </div>
        </div>
      </div>
    </details>

    <details class="panel">
      <summary>Sekundärraster (Layer 2)</summary>
      <div class="panel-body">
        <label class="check"><input type="checkbox" id="layer2_enabled"> Zweite Ebene aktivieren</label>
        <div id="layer2-controls" hidden>
          <div class="field">
            <label for="layer2_type">Typ</label>
            <select id="layer2_type">
              <option value="dots" selected>Punktraster</option>
              <option value="lines">Linienraster</option>
              <option value="squares">Karo</option>
            </select>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="layer2_spacing">Abstand (mm)</label>
              <input type="number" id="layer2_spacing" min="1" max="100" step="0.5" value="20">
            </div>
            <div class="field">
              <label for="layer2_thickness">Strichstärke (mm)</label>
              <input type="number" id="layer2_thickness" min="0.05" max="5" step="0.05" value="0.4">
            </div>
          </div>
          <div class="field">
            <label for="layer2_color">Farbe</label>
            <input type="color" id="layer2_color" value="#cccccc">
          </div>
        </div>
      </div>
    </details>

    <details class="panel">
      <summary>Drehung &amp; Krümmung</summary>
      <div class="panel-body">
        <div class="field">
          <label for="rotation">Drehung (°)</label>
          <input type="range" id="rotation" min="-90" max="90" step="1" value="0" aria-valuetext="0 Grad">
          <output for="rotation" id="rotation_out">0°</output>
        </div>

        <fieldset class="field-row segmented">
          <legend>Anwenden auf</legend>
          <label><input type="radio" name="rotation_target" value="all" checked> alles</label>
          <label><input type="radio" name="rotation_target" value="horizontal"> nur horizontale</label>
          <label><input type="radio" name="rotation_target" value="vertical"> nur vertikale</label>
        </fieldset>

        <hr class="sep">

        <fieldset class="field-row segmented">
          <legend>Krümmung</legend>
          <label><input type="radio" name="curve_mode" value="none" checked> aus</label>
          <label><input type="radio" name="curve_mode" value="wave"> Welle</label>
          <label><input type="radio" name="curve_mode" value="arc"> Bogen</label>
        </fieldset>

        <div class="field-row">
          <div class="field">
            <label for="curve_amp">Amplitude (mm)</label>
            <input type="number" id="curve_amp" min="0" max="50" step="0.5" value="3">
          </div>
          <div class="field">
            <label for="curve_freq">Frequenz</label>
            <input type="number" id="curve_freq" min="0.1" max="10" step="0.1" value="1">
          </div>
        </div>
      </div>
    </details>

    <details class="panel">
      <summary>Beschriftung &amp; Lineal</summary>
      <div class="panel-body">
        <label class="check"><input type="checkbox" id="rulers_enabled"> Lineal anzeigen</label>
        <div id="rulers-controls" hidden>
          <div class="field-row">
            <div class="field">
              <label for="rulers_unit">Einheit</label>
              <select id="rulers_unit">
                <option value="mm">Millimeter</option>
                <option value="cm" selected>Zentimeter</option>
                <option value="inch">Zoll</option>
              </select>
            </div>
            <div class="field">
              <label for="rulers_position">Position</label>
              <select id="rulers_position">
                <option value="both" selected>Links + Oben</option>
                <option value="left">nur Links</option>
                <option value="top">nur Oben</option>
                <option value="all">Alle Seiten</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </details>

    <details class="panel">
      <summary>Lochrand</summary>
      <div class="panel-body">
        <div class="field">
          <label for="punch_type">Markierung</label>
          <select id="punch_type">
            <option value="none" selected>aus</option>
            <option value="2hole">2-Loch (DIN A4)</option>
            <option value="4hole">4-Loch (DIN A4)</option>
            <option value="spiral">Spiralbindung</option>
          </select>
        </div>
        <p class="hint">Markiert die Lochpositionen am linken Rand.</p>
      </div>
    </details>

    <details class="panel">
      <summary>Kopfzeile</summary>
      <div class="panel-body">
        <label class="check"><input type="checkbox" id="header_enabled"> Kopfzeile anzeigen</label>
        <div id="header-controls" hidden>
          <div class="field">
            <label for="header_text">Text</label>
            <input type="text" id="header_text" maxlength="80" value="">
          </div>
          <div class="field-row">
            <div class="field">
              <label for="header_position">Position</label>
              <select id="header_position">
                <option value="top-left">oben links</option>
                <option value="top-center" selected>oben mittig</option>
                <option value="top-right">oben rechts</option>
                <option value="bottom-left">unten links</option>
                <option value="bottom-center">unten mittig</option>
                <option value="bottom-right">unten rechts</option>
              </select>
            </div>
            <div class="field">
              <label for="header_size">Größe (pt)</label>
              <input type="number" id="header_size" min="6" max="48" step="1" value="11">
            </div>
          </div>
          <label class="check"><input type="checkbox" id="header_date"> Datumsfeld am rechten Rand</label>
        </div>
      </div>
    </details>

    <details class="panel">
      <summary>Export</summary>
      <div class="panel-body">
        <div class="actions">
          <button type="button" id="btn_pdf" class="btn primary">PDF herunterladen</button>
          <button type="button" id="btn_svg" class="btn">SVG</button>
          <button type="button" id="btn_png" class="btn">PNG</button>
          <button type="button" id="btn_print" class="btn">Drucken</button>
        </div>
        <p class="hint">PDF und SVG werden vektorisiert exportiert.</p>
      </div>
    </details>

    <details class="panel">
      <summary>Mehrseitiges PDF</summary>
      <div class="panel-body">
        <p class="hint">Aktuelle Konfiguration als „Schnappschuss" speichern und mehrere zu einem PDF zusammenfügen.</p>
        <div class="actions">
          <button type="button" id="btn_snap_add" class="btn">+ Aktuelle Seite merken</button>
          <button type="button" id="btn_snap_clear" class="btn ghost">Stapel leeren</button>
        </div>
        <ol id="snap_list" class="snap-list" aria-live="polite"></ol>
        <button type="button" id="btn_pdf_stack" class="btn primary" disabled>Mehrseitiges PDF erzeugen</button>
      </div>
    </details>

    <details class="panel">
      <summary>Konfiguration teilen</summary>
      <div class="panel-body">
        <div class="actions">
          <button type="button" id="btn_share_url" class="btn">Permalink in Zwischenablage</button>
        </div>
        <p class="hint">Tastaturkürzel: <kbd>P</kbd> PDF · <kbd>S</kbd> SVG · <kbd>R</kbd> Reset · <kbd>←</kbd> <kbd>→</kbd> Drehung</p>
      </div>
    </details>

    <div class="reset-row">
      <button type="reset" id="btn_reset" class="btn ghost">Zurücksetzen</button>
    </div>
  </form>

  <section class="preview" aria-label="Vorschau">
    <div class="preview-meta" aria-live="polite">
      <span id="meta_format">A4 · Hochformat</span>
      <span id="meta_size">210 × 297 mm</span>
    </div>
    <div class="preview-stage" id="stage">
      <canvas id="canvas" aria-label="Raster-Vorschau" role="img"></canvas>
      <div id="loading_overlay" class="loading-overlay" hidden>
        <div class="spinner" aria-hidden="true"></div>
        <p id="loading_text">Erzeuge PDF…</p>
      </div>
    </div>
  </section>

</main>

<?php
// Cache-Busting: Versionssuffix pro Datei
$jsBase = __DIR__ . '/js/';
$v = function ($file) use ($jsBase) {
    return @filemtime($jsBase . $file) ?: time();
};
?>
<script src="<?= $rootPath ?>lib/jspdf.umd.min.js" defer></script>
<script src="<?= $rootPath ?>js/presets.js?v=<?= $v('presets.js') ?>" defer></script>
<script src="<?= $rootPath ?>js/grid-types.js?v=<?= $v('grid-types.js') ?>" defer></script>
<script src="<?= $rootPath ?>js/export.js?v=<?= $v('export.js') ?>" defer></script>
<script src="<?= $rootPath ?>js/raster.js?v=<?= $v('raster.js') ?>" defer></script>

<?php include '_inc/footer.php'; ?>
