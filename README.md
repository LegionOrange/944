# Lars Garage — Porsche 944 Widebody

Interaktiv 3D-konfigurator: https://legionorange.github.io/944/

God jul Lars! 🎄

## Filer

- `index.html` — Three.js-konfigurator i "Lars Garage" (svenska). Kameravyer: Helbild, Insidan / Kupé, Underrede / Hjulupphängning, Fram, Bak. Kaross-läge Normal / Röntgen / Dold, sprängskiss, lackfärg, bakvinge (GT / Ducktail / Av), frontsplitter, fälgfärg, bromsok, höjd/fjädring, snurrande hjul.
- `porsche-944-green-v2.glb` — 1:1 (meter), Y uppåt, front mot +X, står på hjulen (Y=0). Modulär nodhierarki med separata namngivna delar: `Body_Shell`, `Glass_Windows`, `Rear_Wing`, `Front_Splitter`, `Rear_Diffuser`, `Wheel_FL/FR/RL/RR` (Tire + Rim, pivot i hjulcentrum), `Brake_FL/FR/RL/RR` (Disc + Caliper), `Suspension_Front`, `Suspension_Rear`, `Drivetrain_Engine_Transaxle`, `Exhaust_SidePipes`, `Interior_Floor_Tunnel`, `Interior_RollCage`, `Interior_Seats`, `Interior_Dashboard_Steering`. PBR-material.
- `porsche-944-green-v2.stl` — 1:24, millimeter, **Y uppåt** (X = längd, Z = bredd), botten på Y=0, öppna fönster. Orienterad så att mobilens 3D-visare (som tolkar Y som uppåt) visar bilen liggande på hjulen.
- `porsche-944-green-v2-print-zup-1to24.stl` — samma modell men Z uppåt för slicers (finns lokalt).
- `porsche-944-modular-parts.zip` — varje del som egen STL i `parts/` (1:24, mm, Y uppåt, i monteringsläge så att delarna passar ihop när de laddas tillsammans).
- `preview-v2-grid.png` — renderad kontrollbild från sex vinklar.

## Mått (uppmätta i GLB)

| Mått | Uppmätt | Porsche 944 |
|---|---|---|
| Hjulbas | 2400 mm | 2400 mm |
| Längd inkl. splitter/vinge | 4313 mm | ~4300 mm |
| Bredd exkl. speglar | ~1900 mm | ~1920 mm (widebody) |
| Bredd inkl. speglar | 1989 mm | – |
| Takhöjd (takplåt) | 1242–1250 mm | 1230–1250 mm |
| Takspoiler/scoop | 1313 mm | – |
| Hjuldiameter | 645 mm | 640–650 mm |
