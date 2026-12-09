# Presenter system

The presenter is a small character that reacts beside the diagram (thinking, pointing, surprised…). It sits in its own band between the stage and the captions, so it never covers either.

> The built-in character is an **original placeholder** drawn in code (flat-vector bust). It is not final art and not a copy of any existing character. Replace it with your own illustration or reaction photos when ready.

## Poses (exact names)

`neutral`, `thinking`, `pointLeft`, `pointRight`, `pointUp`, `explaining`, `surprised`, `confused`, `happy`, `confident`

`neutral` is required: it is the fallback for any pose you do not provide.

## Using it

```tsx
<Presenter
  side="left"                       // "left" | "right" (bottom corners of the presenter band)
  scale={1}                         // 1 = 275 px tall
  anchor={{ x: 300, y: 1285 }}      // optional: bottom-centre in canvas px
  offset={{ x: 0, y: 0 }}
  visible                           // false hides it (per scene / per video)
  enterAt={20} exitAt={600}         // global frames
  idle                              // subtle breathing, blink and sway
  timeline={[
    { at: 0, pose: "thinking" },
    { at: 96, pose: "confused" },
    { at: 300, pointAt: { x: 800, y: 910 } },   // chooses pointLeft / pointRight / pointUp toward a component
  ]}
/>
```

Poses follow **scene timing**, not speech. There is no lip sync. When you later have real narration timestamps, move the keyframes to match them.

## Using your own images

1. Make one transparent image per pose. Cut-out head-and-shoulders or half-body.
2. Save them as `public/presenters/<name>/<pose>.png` (or `.webp`). For personal photos use `public/presenters/personal/<name>/` (git-ignored).
3. Use them:

```tsx
<Presenter assets={{ kind: "images", dir: "presenters/personal/roeun", ext: "png",
  availablePoses: ["neutral", "thinking", "happy"],          // optional, others fall back to neutral
  size: { width: 1200, height: 1100 } }} ... />
```

### Image requirements

| Item | Recommendation |
| --- | --- |
| Format | PNG or WebP with a real alpha channel (transparent background) |
| Size | about 1200×1100 px, same size and same framing for every pose |
| Alignment | Keep the shoulders on the bottom edge and the head at the same position, so poses do not jump |
| Look | Side-lit, no hard background halos; trim stray pixels at the edges |
| Names | lowercase-first camelCase exactly as listed above |
| Missing pose | Falls back to `neutral` (check `npm run verify:assets`, it requires `neutral`) |

Only use images you own or have the right to use. No external AI image APIs are used.

## Rules

- Optional per scene and per video: omit `<Presenter>` or pass `visible={false}`.
- Keep it inside the presenter band (`STAGE.presenter` in `src/lib/layout.ts`); the layout tests check this for Demo V2.
- Pointing targets are canvas coordinates. Point at the component you are explaining.
