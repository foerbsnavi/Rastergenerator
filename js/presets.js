/* ─────────────────────────────────────────────────────────────
   presets.js — Vorlagen für den Rastergenerator.
   Jeder Preset überschreibt nur die genannten Form-Felder.
   ───────────────────────────────────────────────────────────── */

(function (root) {
  "use strict";

  const PRESETS = {
    "mm_a4": {
      label: "Millimeterpapier A4",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 0, margin_right: 0, margin_bottom: 0, margin_left: 0,
        bg_color: "#ffffff", border: true,
        grid_type: "mm",
        thickness: 0.2, color: "#1a1a1a", line_style: "solid",
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    },
    "bullet_a5": {
      label: "Bullet Journal A5",
      values: {
        paper: "A5", orientation: "portrait",
        margin_top: 10, margin_right: 10, margin_bottom: 10, margin_left: 10,
        bg_color: "#fffbf2", border: false,
        grid_type: "dots",
        dot_spacing: 5, dot_size: 0.6,
        color: "#888888", thickness: 0.25,
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    },
    "arch_a3_iso": {
      label: "Architektur A3 isometrisch",
      values: {
        paper: "A3", orientation: "landscape",
        margin_top: 10, margin_right: 10, margin_bottom: 10, margin_left: 20,
        bg_color: "#ffffff", border: true,
        grid_type: "iso", iso_spacing: 5,
        color: "#3a3a3a", thickness: 0.15,
        rotation: 0, rotation_target: "all", curve_mode: "none",
        punch_type: "4hole"
      }
    },
    "music_a4": {
      label: "Notenheft A4 quer",
      values: {
        paper: "A4", orientation: "landscape",
        margin_top: 12, margin_right: 12, margin_bottom: 12, margin_left: 12,
        bg_color: "#ffffff", border: false,
        grid_type: "music", music_line_gap: 2.5, music_system_gap: 14,
        color: "#1a1a1a", thickness: 0.3, line_style: "solid",
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    },
    "ruled_class2": {
      label: "Schreibheft Klasse 2",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 15, margin_right: 12, margin_bottom: 15, margin_left: 25,
        bg_color: "#ffffff", border: false,
        grid_type: "ruled", ruled_class: "2", ruled_scale: 1,
        color: "#3366cc", thickness: 0.35,
        rotation: 0, rotation_target: "all", curve_mode: "none",
        punch_type: "4hole"
      }
    },
    "sketch_a5": {
      label: "Skizzenpapier A5 (5 mm)",
      values: {
        paper: "A5", orientation: "portrait",
        margin_top: 8, margin_right: 8, margin_bottom: 8, margin_left: 8,
        bg_color: "#ffffff", border: false,
        grid_type: "lines", h_spacing: 5, v_spacing: 5,
        color: "#bfbfbf", thickness: 0.15,
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    },
    "karo_5_a4": {
      label: "Karo 5 mm A4 (jede 5. betont)",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 10, margin_right: 10, margin_bottom: 10, margin_left: 25,
        bg_color: "#ffffff", border: false,
        grid_type: "squares", h_spacing: 5, v_spacing: 5,
        emphasize: 5, color: "#1a1a1a", thickness: 0.2,
        rotation: 0, rotation_target: "all", curve_mode: "none",
        punch_type: "4hole"
      }
    },
    "log_a4": {
      label: "Logarithmenpapier A4",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 15, margin_right: 15, margin_bottom: 15, margin_left: 15,
        bg_color: "#ffffff", border: true,
        grid_type: "log", log_decades_x: 3, log_decades_y: 3,
        color: "#1a1a1a", thickness: 0.2,
        rotation: 0, rotation_target: "all", curve_mode: "none",
        rulers_enabled: false
      }
    },
    "hex_rpg_a4": {
      label: "Hex-Karte A4 (RPG)",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 10, margin_right: 10, margin_bottom: 10, margin_left: 10,
        bg_color: "#fbfaf3", border: true,
        grid_type: "hex", hex_size: 10,
        color: "#666666", thickness: 0.3,
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    },
    "polar_a4": {
      label: "Polarkoordinaten A4",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 10, margin_right: 10, margin_bottom: 10, margin_left: 10,
        bg_color: "#ffffff", border: true,
        grid_type: "polar", polar_step: 10, polar_rays: 36,
        color: "#1a1a1a", thickness: 0.2,
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    },
    "punch_a4": {
      label: "Klassisches Linienpapier mit Lochrand",
      values: {
        paper: "A4", orientation: "portrait",
        margin_top: 12, margin_right: 12, margin_bottom: 12, margin_left: 25,
        bg_color: "#ffffff", border: false,
        grid_type: "lines", h_spacing: 8, v_spacing: 8,
        color: "#3366cc", thickness: 0.25,
        rotation: 0, rotation_target: "all", curve_mode: "none",
        punch_type: "4hole"
      }
    },
    "engineering": {
      label: "Engineering A3 (mm + Achsfarbe)",
      values: {
        paper: "A3", orientation: "landscape",
        margin_top: 10, margin_right: 10, margin_bottom: 10, margin_left: 10,
        bg_color: "#ffffff", border: true,
        grid_type: "mm",
        color: "#1a1a1a", thickness: 0.18,
        separate_axis_colors: true,
        color_h: "#cc3333", color_v: "#1a1a1a",
        rulers_enabled: true, rulers_unit: "cm", rulers_position: "both",
        rotation: 0, rotation_target: "all", curve_mode: "none"
      }
    }
  };

  root.RasterPresets = {
    list: PRESETS,
    apply: function (form, key) {
      const p = PRESETS[key];
      if (!p) return false;
      const v = p.values;
      for (const id in v) {
        // Bevorzuge document.getElementById, weil form.elements bei Radio-Gruppen
        // mit gleichem Namen eine RadioNodeList liefert, und bei <select> die
        // length-Property gesetzt ist (Anzahl Optionen).
        const el = document.getElementById(id);
        if (el instanceof HTMLElement) {
          if (el.type === "checkbox") el.checked = !!v[id];
          else el.value = v[id];
        } else {
          // Radio-Group via name
          const radio = form.querySelector(`input[name="${id}"][value="${v[id]}"]`);
          if (radio) radio.checked = true;
        }
      }
      return true;
    }
  };
})(window);
