# Third-party notices

This site includes or uses the following third-party software and data services. The list reflects the repository files reviewed on 2026-11-16; it is not a legal opinion or a guarantee about every historic content source.

## Software

- **PDF.js 3.11.174** (`lib/pdf.js`, `lib/pdf.worker.js`) — Copyright 2023 Mozilla Foundation; Apache License 2.0. The distributed JavaScript files retain Mozilla's license notices. [License text](https://github.com/mozilla/pdf.js/blob/v3.11.174/LICENSE).
- **JSZip 3.10.1** (`lib/jszip.min.js`) — Copyright Stuart Knightley; dual-licensed MIT or GPL-3.0-or-later. This project relies on the MIT option. JSZip's bundle also attributes **pako**, MIT-licensed. [JSZip license](https://github.com/Stuk/jszip/blob/v3.10.1/LICENSE.markdown) · [pako license](https://github.com/nodeca/pako/blob/master/LICENSE).
- **pdf-lib 1.17.1** — loaded from jsDelivr on PDF rotation pages; MIT License, Copyright Andrew Dillon. [License](https://github.com/Hopding/pdf-lib/blob/v1.17.1/LICENSE.md).

## Data and hosted assets

- **Open-Meteo geocoding and weather data** are requested by the city weather pages. The site displays attribution and uses the data under the applicable terms and CC BY 4.0 attribution requirements. The free API is limited to non-commercial use; Open-Meteo lists advertising-supported websites as commercial. Do not enable ads on the weather feature while using the free endpoint. If the site becomes ad-supported, obtain a commercial API licence or replace the data source first. [Terms](https://open-meteo.com/en/terms) · [Attribution licence](https://open-meteo.com/en/license).
- Google Fonts requests were removed from HTML on 2026-11-16 (and from `gunun-kelimesi/style.css` on 2026-12-20). The site uses the self-hosted Schibsted Grotesk font (SIL OFL 1.1, see below); no external font files are loaded.
- `adsense-logo.png` and `favicon.svg` are project assets; no third-party stock-photo or illustration files were found in the repository scan. Ownership/provenance of project-created assets and quiz wording still depends on the original author records.

The site's original HTML, CSS, JavaScript, branding and written copy have no repository-wide open-source licence declaration. No license is granted here to reuse those project materials. Contact the site owner before reuse.

## Archivo (typeface)

- Source: The Archivo Project Authors (Omnibus-Type), via the `@fontsource-variable/archivo` package (`/fonts/archivo-latin.woff2`, `/fonts/archivo-latin-ext.woff2`)
- Licence: SIL Open Font License 1.1 — full text in `/fonts/ARCHIVO-OFL.txt`
- Self-hosted; no request is sent to a third-party font server.

## qrcode-generator 1.4.4
Copyright (c) 2009 Kazuhiko Arase. MIT License. Used by the QR Code Studio (`/lib/qrcode.js`).

## tesseract.js 5.1.1 (loaded on demand from cdn.jsdelivr.net)
Copyright (c) 2016 Naptha / tesseract.js contributors. Apache License 2.0. Used by the OCR tool; language data from the tessdata project (Apache License 2.0).

## Schibsted Grotesk (typeface)

- Source: The Schibsted Grotesk Project Authors, via the `@fontsource-variable/schibsted-grotesk` package (`/fonts/schibsted-latin.woff2`, `/fonts/schibsted-latin-ext.woff2`).
- Licence: SIL Open Font License 1.1; full text in `/fonts/SCHIBSTED-GROTESK-OFL.txt`.

## Tabler Icons

- Source: Tabler Icons by Paweł Kuna (https://tabler.io/icons), a subset bundled in `/brand/icons.svg`.
- Licence: MIT. Copyright (c) 2020-2026 Paweł Kuna. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction, provided this copyright notice and permission notice are included. The Software is provided "as is", without warranty of any kind.

## İBB traffic index

- Istanbul traffic index values are read directly by the visitor's browser from the İstanbul Büyükşehir Belediyesi traffic service (`tkmservices.ibb.gov.tr`) and shown with source and time. Nothing is stored or republished.
