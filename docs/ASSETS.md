# Asset licensing manifest

| Asset group                          | Origin                                                     | Supplier or source                                                                            | Use and verification                                                                                      |
| ------------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Focus Studio environments            | Original imagery generated for LifeCanvas                  | OpenAI image generation                                                                       | Eight optimized WebP scene files listed below. Check the applicable service terms before release.         |
| Ambient sound layers                 | Procedural synthesis in application code                   | Browser Web Audio API                                                                         | No external audio recordings. Review source and verify the built application makes no streaming requests. |
| LifeCanvas icon                      | Original application markup                                | `public/icon.svg`                                                                             | App icon.                                                                                                 |
| Session and progress cards           | Generated client-side from app text and drawing primitives | Browser Canvas API                                                                            | System fonts and drawing primitives. No remote images.                                                    |
| Social card                          | LifeCanvas wordmark on the generated Misty Forest scene    | `public/social-card.jpg`                                                                      | Static Open Graph image.                                                                                  |
| Inter Variable and Fraunces Variable | Fontsource packages                                        | [Inter](../public/licenses/inter-OFL.txt) and [Fraunces](../public/licenses/fraunces-OFL.txt) | SIL Open Font License 1.1. Font files and notices ship locally.                                           |

## Environment files

The eight fullscreen scenes were regenerated as individual original photorealistic images at native 1672 × 941. No existing low-resolution scene was upscaled. Optimized native-width masters are tracked as WebP. The lossless native PNG masters are available in the review archive. Each scene also has a 960 px landscape variant, 529 px native-width portrait crop, 360 px compact portrait variant, and separate 320 × 180 gallery thumbnail. Focus Studio uses viewport aspect ratio and pixel density to select delivery assets. Countdown art and share cards use the same native scene assets. The existing social card remains a derivative of the earlier original Misty Forest image.

| Scene                 |   Native WebP |
| --------------------- | ------------: |
| `alpine-retreat.webp` | 407,786 bytes |
| `grand-library.webp`  | 353,822 bytes |
| `misty-forest.webp`   | 291,702 bytes |
| `ocean-escape.webp`   | 358,784 bytes |
| `rainy-cafe.webp`     | 404,500 bytes |
| `tokyo-nights.webp`   | 316,706 bytes |
| `winter-cabin.webp`   | 425,044 bytes |
| `zen-garden.webp`     | 548,038 bytes |

When adding third-party media, record its filename, author, original source, license and version, and any required attribution. Keep a copy of the applicable license for redistributed files. Obtain any required permission before publication.

## Release provenance review

The eight scenes were generated for LifeCanvas in this workspace. The mobile crop, thumbnails, and social card are derivatives of those scenes. The icon is project-authored. All six ambient layers are synthesized in `src/ambient.ts`; there are no third-party recordings or audio files in the static asset tree. The Inter and Fraunces OFL notices are bundled alongside the application.

OpenAI's individual Terms of Use and Services Agreement describe ownership of output as between the parties, subject to applicable law and the stated terms. This records the source and conditions. The publishing owner should confirm the account agreement that governed generation and sign off before commercial release. [Individual terms](https://openai.com/policies/terms-of-use/) · [Services agreement](https://openai.com/policies/services-agreement/)

The Phase 2 home-screen icons are raster exports of the original LifeCanvas icon. Occasion cards use CSS-generated motifs and the sharing layouts use Canvas artwork. When a share export includes a scene, it uses the same project-generated WebP listed above.

Daily Wisdom contains 18 pieces of original LifeCanvas wording. Source-based entries are explicitly labeled as original paraphrases and include a work, passage, and reference URL in `src/wisdom.ts`. The selection does not redistribute modern translation text. Metronome tones are synthesized in `src/metronome.ts` and contain no third-party recordings.

## Final refinement audio and brand studies

- The five metronome voices and completion chime are original procedural Web Audio sounds in `src/metronome.ts` and `src/ambient.ts`. No recordings or third-party samples are shipped. Wooden Pendulum and Antique Clock alternate modal resonances across a two-beat loop. Listening preference and comfort require owner review.
- The three BetterDays concept marks under `docs/brand/` were drawn for this review. They are reference assets outside the running application.

## Production redistribution inventory

`npm run build` reads the installed package versions and full license texts from the lockfile-resolved installation. The generated `/notices/` links to React, React DOM and Scheduler (MIT), Lucide (ISC with applicable Feather MIT text), and Vite (build-tool and client helper provenance). Existing Inter and Fraunces OFL 1.1 notices ship under `/licenses/`. The notices describe third-party material and do not grant a license to LifeCanvas.

| Asset                                          | Location and source                                                                     | Commercial review                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Eight generated environments and derivatives   | `public/environments/`, original project generations listed above                       | Account terms, provenance and commercial approval require owner confirmation             |
| Social image                                   | `public/social-card.jpg`, derivative of generated Misty Forest and project wordmark     | Same approval as the scene                                                               |
| Inter and Fraunces                             | Locally distributed Fontsource files, versions resolved by lockfile                     | OFL 1.1 with corresponding notices shipped                                               |
| App icons and illustrations                    | `public/icon.svg`, install PNGs derived from that original, CSS motifs generated in app | Project-authored per repository; confirm publishing ownership                            |
| Ambient sound, metronome and completion effect | Original procedural synthesis in `src/ambient.ts` and `src/metronome.ts`                | No external sample or recordings identified                                              |
| Daily Wisdom                                   | Original wording and labeled paraphrases with references in `src/wisdom.ts`             | Review attribution and consent settings. No modern translation redistribution identified |

## MyNextSelf release assets

The owner supplied the Inner Compass geometry and brand palette. The new SVG symbols and lockups follow that geometry. Horizontal and stacked wordmarks use locally outlined Fraunces at weight 550. The outlines were generated from the Fraunces variable typeface in the Google Fonts repository, under the existing Fraunces OFL notice. Standalone SVGs need no font requests. Static pages ship the lockfile-resolved Latin Fraunces and Inter fonts alongside their existing OFL notices.

The raster set was generated locally from the same compass geometry, with a padded maskable icon. It includes 16 and 32 px PNGs, an ICO with 16, 32 and 48 px layers, a 180 px touch icon, 192 and 512 px install icons, and a 512 px maskable icon. The 1200 × 630 social card and 1080 × 1080 profile image use the compass and approved palette. View SVGs and the profile image in `public/brand/`. No image generation service or remote font is part of the release runtime.

Existing photographic scenes retain the original provenance and commercial-review gate above. This release does not independently establish exclusive rights to the new mark or approve redistribution of the scene assets.

The source used for the outlined wordmark was the [Fraunces variable font in Google Fonts](https://github.com/google/fonts/tree/main/ofl/fraunces), SHA-256 `177ff6c0f14e5550a3c624247cd1189611d4eb65d000b14944c63d967958abbb`. The outline uses FontTools. Pillow generated the local raster variants without adding a project dependency.
