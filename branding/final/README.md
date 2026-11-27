# Pléchap — kit de marque final

Identité retenue : **combinaison monogramme « p » + logotype « pléchap »**.
Le monogramme reprend la hampe du « l » et le contreforme carré du « p » ; le logotype est un tracé vectoriel sur mesure (contours de police convertis en paths, crénage optique, accent du « é » transformé en carré corail signature).

## Structure des fichiers

### SVG (sources éditables — format principal)

| Fichier | Usage |
|---|---|
| `logo-horizontal-couleur.svg` | En-tête de site sur fond clair (encre + corail) |
| `logo-horizontal-nb.svg` | Idem, noir & blanc |
| `logo-horizontal-sombre.svg` | Idem, fond sombre (papier + corail) |
| `logo-vertical-couleur.svg` / `-nb` / `-sombre` | Version verticale (cartes, affiches, packaging) |
| `icone-couleur.svg` / `-nb` / `-sombre` | Monogramme seul, sans fond |
| `logotype-couleur.svg` / `-nb` / `-sombre` | Mot « pléchap » seul |
| `logotype-sans-accent-couleur.svg` / `-nb` / `-sombre` | Mot « plechap » sans accent (URL, réseaux où l'accent est impossible) |
| `icone-app.svg` / `icone-app-dark.svg` | Icône applicative : monogramme encre sur pastille corail (et variante sombre) |
| `favicon.svg` | Copie de `icone-app.svg`, à la racine web |
| `grille-construction.svg` | Grille de construction visible (repères, lignes de base, zone de l'accent) |

Tous les SVG : groupes nommés (`monogramme`, `logotype`, `logotype-letters`, `accent-point`, `app-icon-bg`, `construction`), couleurs en aplats nommées par usage (`#1B2420` encre, `#F0603A` corail, `#FFF6EA` papier), aucun filtre ni masque, texte converti en tracés.

### Vecteurs exportés

- `pdf/` — 17 PDF vectoriels (un par SVG hors grille).
- `eps/` — 17 EPS (PostScript encapsulé).
- **Pas de `.ai`** : Adobe Illustrator n'est pas disponible dans cet environnement. Les PDF/EPS sont ouvrables dans Illustrator pour finalisation (voir section dédiée).

### PNG transparents (`png/`)

Pour chacun des 15 logos (horizontal, vertical, icône, logotype, logotype sans accent — en couleur, NB, sombre) :

- `*-1024.png`, `*-512.png`, `*-256.png` — larges de 1024 / 512 / 256 px, fond transparent (RGBA).

Icônes app : `icone-app-16/32/48/256/512/1024.png` et `icone-app-dark-1024/256/512.png`.
`test-icone-256.png` est une image de contrôle interne, non contractuelle.

### Icônes web et réseaux

| Fichier | Usage |
|---|---|
| `favicon.ico` | Icône navigateur multi-tailles (16, 32, 48 px — entrées PNG) |
| `favicon.svg` | Icône SVG moderne |
| `apple-touch-icon.png` | 180×180, pastille corail + monogramme (iOS) |
| `icon-192.png` / `icon-512.png` | Icônes manifeste web (PWA) |
| `site.webmanifest` | Manifeste prêt à l'emploi |
| `og-image.png` | 1200×630 — aperçu WhatsApp / Facebook / LinkedIn |
| `social-profile.png` | 800×800 — photo de profil |
| `social-banner.png` | 1500×500 — bannière de profil |

### Documentation

- `index.html` — planche de présentation clair/sombre.
- `snippet-integration.html` — code HTML prêt à coller (en-tête SVG inline + favicon + Open Graph).
- `guide-de-marque.html` — variantes, palette, typographie libre, zone de protection, tailles minimales, bons/mauvais usages.
- `README.md` — ce fichier.

## Finaliser dans Illustrator

Illustrator n'était pas disponible à la génération. Pour un fichier `.ai` natif :

1. Ouvrir `logo-horizontal-couleur.svg` (ou la variante voulue) dans Illustrator.
2. Tout est déjà en tracés : vérifier les points d'ancrage superflus (`Objet > Tracé > Nettoyer`) et fusionner les groupes si besoin.
3. Nommer les calques/couleurs (`encre`, `corail`, `papier`) puis `Fichier > Enregistrer sous` → `.ai` (PDF compatible), et exporter les PDF « haute qualité d'impression ».
4. Les polices sont **uniquement** dans les SVG finaux : le logotype a été construit à partir de contours Bahnschrift convertis en paths. Pour une version 100 % dessinée à la main, retracer les lettres en tant que formes dans Illustrator en s'appuyant sur `grille-construction.svg`.

## Avant usage commercial — recherche d'antériorité

Obligatoire avant déploiement public :

- **OAPI** (Organisation Africaine de la Propriété Intellectuelle) pour l'Afrique francophone.
- **OMPI** (WIPO Global Brand Database) pour l'international.
- Antériorité connue : « PLECHAP SRL » (tôlerie, Argentine) — non concurrentielle mais à évaluer. Sens locaux (éwé, kabiyè, mooré) à valider par un locuteur.

## Notes de production

- PNG produits par rasterisation headless (Chrome) des SVG — fond transparent RGBA.
- PDF/EPS produits via `svglib`/`reportlab` depuis les SVG — vectoriels mais à vérifier visuellement après ouverture dans Illustrator.
- Scripts de génération : `../tools/build_final_svgs.py`, `../tools/export_final.py`. Concepts initialement comparés : `../concepts/`. Pistes abandonnées : `../pistes-ecartees.md`.
