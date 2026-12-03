/** Safe, visually lossless SVGO settings for icon SVGs. */
module.exports = {
  multipass: true,
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          removeViewBox: false,
          // Keep raster <image> payloads intact; we recompress those separately.
          removeUnknownsAndDefaults: {
            keepDataAttrs: true,
          },
        },
      },
    },
  ],
};
