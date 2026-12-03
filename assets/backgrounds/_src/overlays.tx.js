// Tileable paper-and-grime overlay, tiled over the whole screen with MULTIPLY blending.
// It has to stay light (mean luma about 0.8 to 0.9): warm off-white fibres, faint foxing and specks.
//   node <loom>/bin/loom.js build assets/backgrounds/_src/overlays.tx.js --out <scratch dir>
// build.mjs copies only paper_grain_albedo.png to assets/backgrounds/overlays/paper-grain.png.
pal({ paper: "#f0e4cc", paperLight: "#f7efde", paperShade: "#ded0b4", fox: "#c3a57a", grime: "#9c8f7c" })

// long fibres running two ways, pressed tooth, soft cockling
const fibreA = noise({ scale: [3, 44], octaves: 3, seed: 4 })
const fibreB = noise({ scale: [36, 4], octaves: 3, seed: 9 })
const tooth = noise({ scale: 96, octaves: 2, seed: 2 }).as("tooth")
const cockle = noise({ scale: 3, octaves: 3, seed: 7 }).as("cockle")
const fibres = fibreA.mix(fibreB, 0.45).as("fibres")
const height = fibres.mul(0.5).add(tooth.mul(0.3)).add(cockle.mul(0.2))

// foxing: a few soft brown blooms; grime: fine dark specks, patchy
const foxing = cells({ scale: 5, jitter: 1, seed: 11 }).invert().smooth(0.78, 0.98).mul(noise({ scale: 7, seed: 5 }).smooth(0.45, 0.75)).as("foxing")
const specks = dots({ scale: 40, radius: 0.16, jitter: 1, soft: 0.5, seed: 13 }).mul(noise({ scale: 9, seed: 21 }).smooth(0.5, 0.72)).as("specks")
const dust = noise({ scale: 6, octaves: 4, seed: 31 }).smooth(0.5, 0.85).as("dust")

material("paper_grain", { size: 512, depth: 0.008 }, {
  height,
  color: ramp(fibres.mix(tooth, 0.35), ["paperShade", "paper", "paperLight"])
    .mix("fox", foxing.mul(0.4))
    .mix("grime", specks.mul(0.5))
    .mix("paperShade", dust.mul(0.35)),
  rough: 0.92,
})
