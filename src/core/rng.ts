export interface RandomResult {
  value: number;
  rngState: number;
}

export function nextRandom(rngState: number): RandomResult {
  if (!Number.isInteger(rngState) || rngState < 0 || rngState > 0xffffffff) {
    throw new RangeError("RNG state must be an unsigned 32-bit integer");
  }

  const nextState = (Math.imul(1664525, rngState) + 1013904223) >>> 0;
  return {
    value: nextState / 0x100000000,
    rngState: nextState
  };
}
