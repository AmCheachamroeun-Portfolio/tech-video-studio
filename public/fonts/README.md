# Bundled fonts

Both fonts are licensed under the SIL Open Font License 1.1 (see `licenses/`), which permits bundling.
They are variable fonts obtained from the Fontsource npm packages (`@fontsource-variable/*` 5.3.1) and
are loaded through `src/config/fonts.ts`.

| File | Family | Coverage | Weights |
| --- | --- | --- | --- |
| `Inter-Variable-latin.woff2` | Inter | Latin | 100-900 |
| `KantumruyPro-Variable-latin.woff2` | Kantumruy Pro | Latin | 100-700 |
| `KantumruyPro-Variable-khmer.woff2` | Kantumruy Pro | Khmer (U+1780-17FF, U+19E0-19FF, ZWNJ/ZWJ) | 100-700 |
| `JetBrainsMono-Variable-latin.woff2` | JetBrains Mono | Latin (code, terminal, endpoints) | 100-800 |

JetBrains Mono is bundled in addition to the two requested families so code and terminal text renders identically on every machine
(OFL 1.1, see `licenses/JetBrainsMono-OFL.txt`).
