// Rust City foley test set (M1). Offline: `node <chirp>/bin/chirp.js build src/audio/foley.cx.js --out src/audio/out --ogg --no-preview`
// Metal on metal, servo hiss and brass. No melody, no voice. The game varies pitch per play.

// Tock's wheel-foot on stone: a short dull iron tick over a low thud.
sfx("footstep", { vol: 0.5 },
  noise({ color: "white", dur: 0.035, env: [0.001, 0.02, 0.15, 0.03], filter: { type: "lp", from: 3800, to: 900 }, vol: 0.5 }),
  tone({ wave: "fm", fm: { ratio: 2.76, index: 3.2, decay: 0.05 }, freq: 310, dur: 0.05, env: [0.001, 0.03, 0.1, 0.05], vol: 0.35 }),
  tone({ wave: "sine", freq: 120, to: 70, slide: 0.06, dur: 0.07, env: [0.001, 0.04, 0.1, 0.04], vol: 0.55 }))

// Telescoping neck: a servo whine riding up under a breath of air.
sfx("servo", { vol: 1.0 },
  noise({ color: "pink", dur: 0.32, env: [0.03, 0.1, 0.5, 0.12], filter: { type: "lp", from: 1400, to: 5200 }, vol: 0.55 }),
  tone({ wave: "saw", freq: 150, to: 330, slide: 0.3, dur: 0.3, env: [0.02, 0.08, 0.45, 0.08], vol: 0.16, vibrato: { rate: 31, depth: 0.25 } }),
  at(0.3, tone({ wave: "fm", fm: { ratio: 3.1, index: 2.4, decay: 0.04 }, freq: 520, dur: 0.03, env: [0.001, 0.02, 0.1, 0.05], vol: 0.3 })))

// Brass on brass: a pawl dropping home. Used for pickups, panel turns and latches.
sfx("clunk", { vol: 0.6, fx: [reverb({ mix: 0.1 })] },
  noise({ color: "brown", dur: 0.05, env: [0.001, 0.03, 0.2, 0.05], filter: { type: "lp", cutoff: 1800 }, vol: 0.7 }),
  tone({ wave: "fm", fm: { ratio: 1.41, index: 4.5, decay: 0.09 }, freq: 196, dur: 0.09, env: [0.001, 0.06, 0.15, 0.14], vol: 0.5 }),
  at(0.045, tone({ wave: "fm", fm: { ratio: 2.24, index: 3, decay: 0.05 }, freq: 392, dur: 0.05, env: [0.001, 0.03, 0.1, 0.1], vol: 0.22 })))

// A metallic sigh for shrugs and refusals: air let out of a small bellows.
sfx("sigh", { vol: 1.3 },
  noise({ color: "pink", dur: 0.38, env: [0.06, 0.12, 0.4, 0.2], filter: { type: "lp", from: 2600, to: 500 }, vol: 0.5 }),
  tone({ wave: "triangle", freq: 240, to: 150, slide: 0.36, dur: 0.36, env: [0.05, 0.1, 0.3, 0.12], vol: 0.12 }))

bank("foley", ["footstep", "servo", "clunk", "sigh"])
