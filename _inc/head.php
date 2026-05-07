<?php
// Erwartet: $pageTitle, optional $pageDescription, $rootPath, $noindex
$pageTitle       = isset($pageTitle) ? $pageTitle . ' — Rastergenerator' : 'Rastergenerator — Raster als PDF, SVG und PNG';
$pageDescription = $pageDescription ?? 'Erstelle frei konfigurierbare Raster (Linien, Punkte, Karo, Millimeterpapier, Isometrie, Hexagonal, Polar, Notenlinien, Schreibhilfe, Logarithmisch) im gewünschten DIN-Format und lade sie als PDF, SVG oder PNG.';
$rootPath        = $rootPath ?? '';
$noindex         = $noindex   ?? false;

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host   = $_SERVER['HTTP_HOST'] ?? 'rastergenerator';
$path   = strtok($_SERVER['REQUEST_URI'] ?? '/', '?'); // Query-String abschneiden
$canonical = $scheme . '://' . $host . '/' . ltrim($path, '/');
?><!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></title>
  <meta name="description" content="<?= htmlspecialchars($pageDescription, ENT_QUOTES, 'UTF-8') ?>">
  <meta name="robots" content="<?= $noindex ? 'noindex, nofollow' : 'index, follow' ?>">
  <link rel="canonical" href="<?= htmlspecialchars($canonical, ENT_QUOTES, 'UTF-8') ?>">

  <meta property="og:type" content="website">
  <meta property="og:title" content="<?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?>">
  <meta property="og:description" content="<?= htmlspecialchars($pageDescription, ENT_QUOTES, 'UTF-8') ?>">
  <meta property="og:url" content="<?= htmlspecialchars($canonical, ENT_QUOTES, 'UTF-8') ?>">
  <meta name="twitter:card" content="summary">

<?php
// Cache-Busting: Versionssuffix per Datei-Modifikationszeit
$cssMtime = @filemtime(__DIR__ . '/../styles/style.css') ?: time();
?>
  <link rel="icon" href="<?= $rootPath ?>favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="<?= $rootPath ?>styles/style.css?v=<?= $cssMtime ?>">

<?php if (empty($noindex)): ?>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Rastergenerator",
    "description": <?= json_encode($pageDescription, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>,
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Web",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "EUR" }
  }
  </script>
<?php endif; ?>
</head>
<body>
<a class="skip-link" href="#main">Zum Inhalt springen</a>
<header class="site-header">
  <div class="header-inner">
    <a href="<?= $rootPath ?>" class="brand" aria-label="Rastergenerator — Startseite">
      <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <rect x="2" y="2" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <line x1="2" y1="11" x2="30" y2="11" stroke="currentColor" stroke-width="1"/>
        <line x1="2" y1="21" x2="30" y2="21" stroke="currentColor" stroke-width="1"/>
        <line x1="11" y1="2" x2="11" y2="30" stroke="currentColor" stroke-width="1"/>
        <line x1="21" y1="2" x2="21" y2="30" stroke="currentColor" stroke-width="1"/>
      </svg>
      <span class="brand-text">Rastergenerator</span>
    </a>
    <p class="brand-tagline">Raster für Druck und Zeichnung — frei konfigurierbar, sofort als PDF.</p>
  </div>
</header>
