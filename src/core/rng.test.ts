import { describe, expect, it } from "vitest";
import { nextRandom } from "./rng";

function randomSequence(seed: number, length: number): number[] {
  let rngState = seed;
  const values: number[] = [];

  for (let index = 0; index < length; index += 1) {
    const result = nextRandom(rngState);
    values.push(result.value);
    rngState = result.rngState;
  }

  return values;
}

describe("seeded random generator", () => {
  it("produces the same sequence for the same seed", () => {
    expect(randomSequence(123456, 20)).toEqual(randomSequence(123456, 20));
    expect(randomSequence(123456, 20)).not.toEqual(randomSequence(654321, 20));
  });

  it("returns a valid next state and value", () => {
    const result = nextRandom(1);

    expect(result.rngState).toBeGreaterThanOrEqual(0);
    expect(result.rngState).toBeLessThanOrEqual(0xffffffff);
    expect(result.value).toBeGreaterThanOrEqual(0);
    expect(result.value).toBeLessThan(1);
  });
});
