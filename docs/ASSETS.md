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
