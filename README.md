# Lars Garage — Porsche 944 GT3 RS

Realtids 3D-showroom: https://legionorange.github.io/944/

God Jul Lars!

## Användning

- Snurra bilen fritt med mus eller touch.
- Välj lack: **Acid Green**, **90s Motorsport**, **Guards Red Clubsport** eller **Chalk & Carbon**.
- Byt kameravinkel med **Front 3/4**, **Profil** och **Bak 3/4**, eller piltangenterna.
- **Delar** byter bakvinge, fälgar, höjd och aero i realtid.
- **Julkväll** dämpar studion, tänder granen och slår på LED-ljusen.
- **Fotoläge** döljer HUD. Klicka eller tryck `Esc` för att visa den igen.
- **Spec** visar byggspecifikation för vald trim.

Fungerar direkt från repo-roten på GitHub Pages och lokalt via relativa sökvägar.

## Filer

- `index.html` — svensk Gran Turismo-HUD.
- `js/showroom.js` — Three.js-scen, studio, lacker och växelbara delar.
- `porsche-944-v3.glb` — Porsche 944 widebody.
- `mods/` — växelbara fälgar.
- `assets/pbr/` — golvets PBR-texturer.

## Köra lokalt

```bash
python3 -m http.server 8080
```

Öppna sedan `http://localhost:8080/`.

Basmodell: "1991 Porsche 944 Turbo" av DisneyCars på Sketchfab, CC BY 4.0, modifierad med widebody, aero och konfigurator-delar.
