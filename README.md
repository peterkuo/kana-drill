# Kana Drill

A fast, zero-bloat Japanese kana trainer for iPhone, iPad, Android phones and tablets, and desktop browsers. Practice Hiragana and Katakana side-by-side with stroke-order tracing, Web Speech pronunciation, and unlimited listening/reading quizzes — no hearts, no energy limits, no sign-up, and no ads.

- **Public URL (pending initial GitHub Pages publication):** `https://peterkuo.github.io/kana-drill/`
- **Shared Directory:** `https://peterkuo.github.io/webApps/`
- **Version:** `v001 · Beta`

## Features

- **Trace (default view):** Opens directly on `あ` (`a`) ready to trace on a genkō-yōshi grid with animated stroke-order guidance, numbered starting markers, Hiragana/Katakana switch, example word audio, undo/clear, freehand mode, and gentle stroke-progress feedback.
- **Chart:** Full 104-kana reference covering Basic 46 (Seion), Voiced/Semi-voiced 25 (Dakuon/Handakuon), and Combo 33 (Yōon) with Hiragana and Katakana side-by-side, mastery indicators, tap to pronounce, and double-tap to trace.
- **Quiz:** Unlimited 10-question rounds in **Listen → Kana** or **Kana → Romaji** mode across Hiragana, Katakana, or Mix, with `0.7×` slow replay, optional romaji hint, missed-kana review weighting, keyboard shortcuts (`1`–`4`, `R`, `Enter`), and a shareable round summary.
- **Local Progress & JSON Backup:** All practiced flags and quiz accuracy stats stay only on this device. Export/import a JSON backup or reset progress inside **? (Help)**.
- **18 Languages:** English default, Traditional Chinese (`zh-TW`), Simplified Chinese (`zh-CN`), Japanese, Korean, Spanish, Portuguese, French, German, Italian, Russian, Turkish, Arabic (RTL), Hindi, Bengali, Indonesian, Vietnamese, and Thai.

## Audio & Privacy

Pronunciation uses your browser's built-in `speechSynthesis` (`ja-JP`) with zero cloud audio requests or large voice models. If a device lacks a Japanese voice, romaji hints appear automatically so quizzes remain fully usable.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/kana-drill/`. The request uses a fixed title and random cache buster, excluding URL parameters, fragments, progress logs, and user input. Local previews, offline launches, and downloaded HTML files never send analytics.

## Updates and Offline Use

Browser tabs check for a new release when opened or reloaded. An installed Home Screen app keeps a separate copy and updates only when you choose **? → Check for updates and install**. Both modes work offline from their last complete cached copy.

Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to save a standalone fixed-version file. Add to Home Screen via Safari Share menu on iOS/iPadOS or Chrome's ⋮ menu on Android.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
