# A27 • Announcer

## Delivery
All five entries are in docs/assets/ASSET_MANIFEST.json. All fifteen event IDs and eight presets come from packages/content/packs/announcer.json. No placeholder assets. See sizes.csv for byte counts and hashes, audio-check.csv for the decoded audio measurements and debug-checks.json for browser checks.

- ui.announcer_banners — 402311 bytes
- ui.announcer_emblems — 284928 bytes
- vfx.announcer_particles — 54987 bytes
- audio.announcer_voice — 358730 bytes
- audio.announcer_sfx — 218979 bytes

The combined runtime footprint is 1319935 bytes including both audio encodings. The browser selects one encoding per clip. The demo listen.mp3 mixes the voice at 86% and impact at 48% with a 54 ms voice offset for audition only. It follows event order below. The game's audio buses control its actual mix.

## Artwork and rights
Original procedural metallic frames, independent energy layers and additive particle sprites made for this project. Emblems generated with OpenAI ImageGen from the original prompts in PROMPTS.md. No third-party game assets, fonts or trademarks were imported. The generated sheet and the separate four-knight revision are included. Individual 512 square emblem exports are resampled from the generated sheet, not native 512 detail for every icon. Gameplay type remains live, using the existing UI font stack. No font files are distributed. Preview titles are illustrative. Source masters are 1536 x 512 frames and energy layers, 512 x 512 emblems, and 128 x 128 particles. The game uses three WebP atlases and its existing canvas, localization and animation controls. Standalone energy masters are source options, not an additional runtime dependency.

## Sound and rights
Original impact synthesis from oscillators, filtered noise, pitched transients and layered arpeggios. No sampled games, music or external recordings. Voice lines are synthetic US English from [Kokoro-82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0). Used am_fenrir and am_michael style vectors blended 64/36, manually phonemized words, pitch and timing treatment, saturation and short multi-tap ambience. No voice cloning or impersonation. Only rendered audio is delivered, not model files. Masters are 24-bit PCM mono 44.1 kHz, runtime OGG Vorbis and MP3 are separate from the audition mix.

## QA
Chromium Debug Panel at ?announcer, 1366 x 768 desktop, 375 x 812 portrait and 844 x 390 landscape. All 45 checks found the expected title, both graphical elements and active particles. Landscape CSS hides the emblem. Dream Crusher was captured after dismissing the tutorial with the debug controls hidden for capture. Reduced motion used ann-fade. Simulated absent A27 manifest entries rendered the fallback Victory card. Audio buffer starts observed for Dream Crusher. Numerical audio checks cover all 60 files. No physical phone, loudspeaker listening panel or multiplayer match was used.

## Audition order
1. FIRST KICK
2. DOUBLE KICK
3. TRIPLE KICK
4. QUADRA KICK
5. PENTA KICK
6. HEXA KICK
7. GODLIKE
8. LEGENDARY
9. REVENGE
10. SHUTDOWN
11. WIPEOUT
12. DREAM CRUSHER
13. NOT TODAY
14. FIRST FINISH
15. VICTORY
