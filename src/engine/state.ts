/**
 * The single place the engine gets its rules from: the Phaser-free state module in `src/state/`.
 * Engine files import contract functions from here, never from `src/state/` directly.
 */
export * from '../state/index';
