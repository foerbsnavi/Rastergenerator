# Rastergenerator

Webbasierter Rastergenerator zum Erzeugen und Drucken individueller Raster.

**Live:** [raster.brosemedien.de](https://raster.brosemedien.de/)

## Funktionen

- **Rastertypen:** Linien, Punkte, Karo, Millimeter, Isometrie, Hexagonal, Polar, Noten, Schreibhilfe, Log
- **Formate:** alle gängigen DIN-Größen, Hoch- und Querformat
- **Darstellung:** Linienfarbe, Linienart, Drehung, Krümmung
- **Extras:** Lineal, Lochrand, Kopfzeile, Sekundärraster (Layer 2)
- **Export:** PDF, SVG, PNG
- **Mehrseitige PDFs** und teilbare Konfigurationen via URL

## Stack

- PHP für die Seitenstruktur (kein Backend nötig)
- Vanilla JavaScript für Vorschau und Export
- [jsPDF](https://github.com/parallax/jsPDF) für PDF-Export

## Lokal starten

Reicht ein PHP-fähiger Webserver. Kein Build-Schritt.

```bash
php -S localhost:8000
```

Dann `http://localhost:8000/` öffnen.

## Lizenz

MIT
