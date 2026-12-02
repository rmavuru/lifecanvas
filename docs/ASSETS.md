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

The following files are served from `public/environments/`. Verify visual quality at the rendered screen size, especially when a square scene fills a wide viewport.

- `misty-forest.webp` (145,020 bytes)
- `rainy-cafe.webp` (61,066 bytes)
- `ocean-escape.webp` (53,938 bytes)
- `zen-garden.webp` (74,514 bytes)
- `winter-cabin.webp` (50,192 bytes)
- `grand-library.webp` (50,768 bytes)
- `tokyo-nights.webp` (67,598 bytes)
- `alpine-retreat.webp` (45,002 bytes)

When adding third-party media, record its filename, author, original source, license and version, and any required attribution. Keep a copy of the applicable license for redistributed files. Obtain any required permission before publication.

The mobile default scene and files under `public/environments/thumbnails/` are crops and resizes of the same generated environments.

## Release provenance review

The eight scenes were generated for LifeCanvas in this workspace. The mobile crop, thumbnails, and social card are derivatives of those scenes. The icon is project-authored. All six ambient layers are synthesized in `src/ambient.ts`; there are no third-party recordings or audio files in the static asset tree. The Inter and Fraunces OFL notices are bundled alongside the application.

OpenAI's individual Terms of Use and Services Agreement describe ownership of output as between the parties, subject to applicable law and the stated terms. This records the source and conditions. The publishing owner should confirm the account agreement that governed generation and sign off before commercial release. [Individual terms](https://openai.com/policies/terms-of-use/) · [Services agreement](https://openai.com/policies/services-agreement/)

The Phase 2 home-screen icons are raster exports of the original LifeCanvas icon. Occasion cards use CSS-generated motifs and the sharing layouts use Canvas artwork. When a share export includes a scene, it uses the same project-generated WebP listed above.
