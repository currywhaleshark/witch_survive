# 분소 창구와 출동 구역

내장 이미지 생성 도구(image_gen)에 유진의 당직 장면(web/dutygear.webp)을 화풍 참조로 전달했다. 결과는 WebP 품질 88로 저장했다. 두 파일 모두 세로로 다섯 장씩 쌓인 그림이며 web/office.css에서 한 줄씩 표시한다.

직원은 기존 원작 초상을 유지했다. web/paper.webp는 원작의 game/assets/ui/office_v1/note_paper.png를 변환한 것이다. Duty 글꼴은 마루 부리 Bold의 분소 메뉴 글자를 추가해 다시 압축했다.

## web/counters.webp

Produce a background texture atlas for our game's UI. FIVE wide horizontal panoramic strips stacked vertically, full bleed to all four edges, each an equal FIFTH of total image height. Overall canvas tall 4:5 portrait. Each individual strip is very wide: aspect 4:1. A perfectly vertical stack of exactly FIVE EQUAL HEIGHT cinematic panoramic interior BACKGROUNDS. No margins, NO dividers. These must align in horizontal rows like film strips. NO people in any of them, no human silhouettes, no characters, no dialogue, no numbers, no graphics, no legible text, no words. The reference image is only a palette and art style reference for our Korean supernatural district office on a rainy night. Design five different atmospheric interior backdrops, painted Korean anime illustration, visual novel game, dramatic deep colors, warm pools of light contrasted with cool leaking city window glow, detailed yet softly out of focus. We will later overlay a separate character on the left of each, and text on right; focus on environmental storytelling in the backgrounds. Top to bottom in order:
1. Rain streaked window, yellow brass desk lamp, vintage wall clock, files and green metal cabinet, empty Korean municipal service office.
2. A magical lost property office full of wooden cubbies with tiny antique parcels, treasure chests, old labeled boxes, light filtering through in teal, warm vintage hanging lantern.
3. Leather and oak equipment repair workshop, tongs and blacksmith hammers on the wall and little orange sparks from furnace fire glow far right, copper pipes.
4. Dark glass apothecary with glowing purple gemstones in jars, elegant brass hanging moon instruments, shelves of amethyst glass vessels, crystal prisms, lavender and violet lighting.
5. An old government archivist's midnight stamp office, rows of antique wooden rubber stamps on an oak shelf, warm orange lamp, stacks of ledgers, shelves of red leather books.
All five must be visually distinct. Absolutely no people or portraits and no writing or UI. Single atlas.

## web/districts.webp

Create a square 1:1 game environment texture atlas. FIVE EQUAL HEIGHT very wide panoramic scenes stacked vertically. Each strip is exactly 1/5th the height, 5:1 aspect landscape individually. No borders, absolutely no margins, precisely horizontal cuts. This is an anthology of exactly FIVE cinematic Korean nighttime district landscape illustrations for our game's district selection menu. The attached image is only a painting STYLE reference, take its lush, atmospheric, painterly Korean anime game quality and its palette. These are outdoors, no people, no characters, no heads, NO lettering, no discernible writing, no numbers or UI. Bright lantern glows, cool deep navy skies, vivid colors, wet pavement reflections and bold characteristic silhouettes that read instantly even small. Leave left 1/3 of each strip darker for later overlay text, put the focus on the right side. From top to bottom:
1. Nostalgic early 2000s Korean night street market with small striped canvas awnings, strings of many glowing golden light bulbs and warm tangerine paper lanterns, old low shop roofs, rainy city street receding in perspective, neon signs without lettering.
2. Green teal atmospheric Korean underpass market beneath a huge concrete elevated road with concrete pillars and bright mint storefronts, fluorescent lights, puddles.
3. Stormy blue Korean coastal fish market, harbor boats at a pier and brilliant white red lighthouse in distance on right, ice crates in foreground.
4. Smoldering orange industrial Korean factories at night with big silhouetted smokestacks, steam and pipes and red warning lights.
5. Violet magical moonlit city plaza beneath a single iconic illuminated clock tower with a large gold clock face on the right, purple sky and town roofs.
Keep each scene composition distinct. No lettering, no text or interface elements. Five equally tall bands, full bleed.
