# Prompts for the "My goal painting" artwork

These prompts make the finished watercolour for each university. The site draws the pencil stage from the finished painting by itself, so each university needs **one finished painting** and, optionally, **detail layers** for activities.

## Rules before you generate

- **Use a generator whose terms allow commercial use** of what you make, and keep a copy of those terms with the files.
- **Never name a living artist** or upload another artist's painting as a style reference. The style is described in words below.
- **No crests, logos, coats of arms, flags with insignia or written text** in the picture. Real buildings are fine; university branding is not.
- **Square, at least 2048 × 2048 px**, saved as JPG (quality 90) for the painting and PNG with transparency for detail layers.
- **Same look across universities:** generate Oxford first, pick the best result, then use *that image* as the style reference for the others (your own image, not someone else's).
- **Leave room at the bottom:** the paint rises from the ground up, so the lower third should be a square, street or lawn with space for small figures.

File names, as `web/src/lib/goal-art.ts` expects:

| File | What |
|---|---|
| `web/public/goal-art/oxford.jpg` | the finished painting |
| `web/public/goal-art/oxford-reading.png` | detail layer for "reading" (transparent) |
| … | one per activity kind you make |

## Style block (paste at the start of every prompt)

```
Loose urban-sketch watercolour on cold-press paper. Confident black fine-liner ink drawing with lively, slightly wobbly lines, cross-hatching in the shadows and architectural detail drawn by hand. Transparent watercolour washes laid over the ink: warm honey and ochre stone, soft cerulean and ultramarine sky with wet-in-wet blooms, granulating violet-grey shadows, a few splashes and drips of paint. Colour stops short of the edges and fades into white paper, leaving a vignette of unpainted paper around the scene. Bright, hopeful daylight. Square composition, eye-level view from the street, building centred, lower third is an open square or path with space for small figures.
```

## Negative prompt (if the tool has one)

```
text, letters, words, signature, watermark, logo, crest, coat of arms, emblem, flag with symbols, photo, photorealistic, 3D render, CGI, digital painting, oil paint, heavy outlines, cartoon, anime, people in the foreground close-up, cars in the foreground, dark night, frame, border
```

## Scene prompts (style block + one of these)

**Oxford**
```
The Radcliffe Camera in Oxford: a round, domed Palladian library with a ring of paired columns, a balustrade and a lead-grey dome with a small lantern on top. Low iron railings around its lawn, cobbled Radcliffe Square in front, the edges of honey-coloured college buildings and spires on both sides. A few students walking and cycling, tiny and loosely drawn.
```

**Cambridge**
```
King's College Chapel in Cambridge seen across the river from the Backs: a tall late-Gothic chapel with four corner pinnacles and huge perpendicular windows, the classical Gibbs Building beside it, a wide green lawn sloping to the River Cam, one punt on the water, willow trees at the side.
```

**Imperial College London**
```
The Queen's Tower in South Kensington, London: a tall, slender Victorian tower in pale stone and red brick with a green copper-domed top and arched belfry openings, standing alone on a small lawn, with plane trees and the edges of modern campus buildings behind. A few students crossing the lawn.
```

**LSE**
```
A narrow, lively central-London street between modern university buildings in glass, brick and pale stone, with a pedestrian walkway, bicycles, a few trees in planters and students with bags. Busy and urban, seen from street level, older Holborn rooftops and chimneys in the distance.
```

**UCL**
```
The Wilkins Building at UCL in Bloomsbury, London: a grand neoclassical portico with ten Corinthian columns and a wide flight of steps, a shallow dome behind the pediment, and the front quad with its lawn and paths in the foreground. Plane trees at the edges.
```

**King's College London**
```
A long classical stone building on the Strand in London with tall arched windows, seen from the Thames embankment. The river with a low bridge and the soft outline of the city skyline in the background, plane trees along the embankment, a red double-decker bus very small in the distance.
```

**Edinburgh**
```
The Old College of the University of Edinburgh: a monumental neoclassical stone quadrangle with a tall entrance arch flanked by columns, a high dome topped by a small gilded figure, on South Bridge. Grey-gold sandstone, a cobbled street in front, Edinburgh's old-town rooftops and a hint of the castle rock in the far distance.
```

**Warwick**
```
A modern green university campus in the English Midlands: low contemporary buildings in brick, timber and glass around a small lake with reeds, wide paths, students on bicycles, young trees and an open sky. Calm and spacious, seen across the water.
```

## Detail layers (one per activity kind)

Generate these **on top of the finished painting**, with your tool's inpainting or "edit area" feature, so they match its light and perspective. Paint the area for the detail, use the prompt below, then cut the new area out onto a transparent layer of the same size (in Photoshop, Photopea or similar). Keep each detail small: about 5–10% of the picture.

Start every detail prompt with: `Same loose ink and watercolour style as the rest of the picture, small and loosely drawn,`

| Activity kind | Prompt (after the line above) | Where |
|---|---|---|
| reading | a student sitting on a wooden bench reading a book | lower left |
| competition | a small pennant flag with no symbols flying from the roof or dome | top of the building |
| volunteer | a group of three friends talking, one carrying a box | lower middle |
| sport-arts | a bicycle leaning on the railings, a guitar case beside it | lower right |
| course | a student walking with a notebook and a tote bag | lower left of centre |
| work | a young person in a jacket walking briskly with a laptop bag | lower right of centre |
| project | a colourful diamond kite in the sky, its string trailing down | upper right sky |
| leadership | a plain coloured banner with no text hanging from a window | on the building |
| other | a few birds flying across the sky | upper left sky |

## Checklist before you add a file

- [ ] No text, logo or crest anywhere (zoom in on flags, banners and doorways)
- [ ] The building is recognisable and the paper edge is white
- [ ] The lower third has space and nothing important is cut off at the edges
- [ ] The generator's licence for this image is saved
- [ ] Added to `GOAL_ART` in `web/src/lib/goal-art.ts` with a `credit` line (e.g. "Illustration made for InterPass")
