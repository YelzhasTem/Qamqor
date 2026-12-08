# Onest

The brand font of the app, loaded by `src/config/font.ts` through `next/font/local`.

- Source: the npm package `@fontsource/onest` 5.3.2 (Onest by The Onest Project Authors, <https://github.com/simpals/onest>), licensed under the SIL Open Font License 1.1, see [OFL.txt](OFL.txt).
- `onest-400.woff2` to `onest-800.woff2`: one file per weight. Each joins the package's `latin`, `latin-ext`, `cyrillic` and `cyrillic-ext` files of that weight into one font, so a page needs one file per weight and every Kazakh letter (ә ғ қ ң ұ ү һ ө і) is in it.
- To make them again: `npm pack @fontsource/onest@5.3.2`, unpack it, `pip install fonttools brotli`, then `python3 -I scripts/fonts/merge-onest.py <unpacked>/package/files src/assets/fonts/onest`.

The package is not a dependency of the app: the files are copied here once.
