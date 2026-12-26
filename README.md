# Lars Garage — Porsche 944 GT3 RS

Fotorealistisk showroom-konfigurator: https://legionorange.github.io/944/

God Jul Lars!

## Användning

- Välj lack: **Acid Green**, **90s Motorsport**, **Guards Red Clubsport** eller **Chalk & Carbon**.
- Byt kameravinkel med **Front 3/4**, **Profil** och **Bak 3/4**, piltangenterna eller svep.
- **Julkväll** tänder LED-strålkastarna i kvällsstudio.
- **Fotoläge** döljer HUD. Klicka eller tryck `Esc` för att visa den igen.
- **Spec** visar byggspecifikation för vald trim.

Fungerar direkt från repo-roten på GitHub Pages och lokalt via relativa sökvägar.

## Filer

- `index.html` — statisk konfigurator, svenska, utan byggsteg.
- `assets/studio/` — 16 studiobilder (1920×1080 WebP) för fyra trimmar och fyra vyer.

## Köra lokalt

```bash
python3 -m http.server 8080
```

Öppna sedan `http://localhost:8080/`.
