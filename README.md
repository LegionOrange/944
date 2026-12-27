# Lars Garage — Porsche 944 GT3 RS

Interaktiv 3D-showroom: https://legionorange.github.io/944/

God Jul Lars!

## Användning

- Välj lack: **Acid Green**, **90s Motorsport**, **Guards Red Clubsport** eller **Chalk & Carbon**.
- Byt kameravinkel med **Front 3/4**, **Profil** och **Bak 3/4**, piltangenterna eller genom att dra i studion.
- **Julkväll** tänder LED-strålkastarna och den varma julgranen.
- **Fotoläge** döljer HUD. Klicka eller tryck `Esc` för att visa den igen.
- **Delar** byter vinge, fälgar, markfrigång och canards.
- **Spec** visar byggspecifikation för vald trim.

Fungerar direkt från repo-roten på GitHub Pages och lokalt via relativa sökvägar. WebGL krävs.

## Filer

- `index.html` — statisk konfigurator, svenska, utan byggsteg.
- `assets/showroom.js` — Three.js-scen, lacker, kameror och Delar.
- `assets/models/lars-944.glb` — 944 GT3 RS.
- `assets/models/studio.glb` — softbox-studio.
- `assets/tex/` — ljuskartor, vertexljus, julgranslampor och kontaktskugga.
- `assets/vendor/` — Three.js 0.188 och tillägg.

## Köra lokalt

```bash
python3 -m http.server 8080
```

Öppna sedan `http://localhost:8080/`.

## Attribution

- Baskaross: [1991 Porsche 944 Turbo](https://sketchfab.com/3d-models/1991-porsche-944-turbo-570249cd14c342ea947b05fee05245d9) av DisneyCars på Sketchfab, licens [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modellen är modifierad till 944 GT3 RS.
- Texturer, HDRI och rekvisita från [Poly Haven](https://polyhaven.com/), licens [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Three.js, MIT-licens.
