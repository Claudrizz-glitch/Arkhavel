import test from "node:test";
import assert from "node:assert/strict";
import { maxDamage, cleanTags } from "../src/lib/tags.ts";

test("dano máximo de texto com dados", () => {
  assert.equal(maxDamage("1d10"), 10);
  assert.equal(maxDamage("1d20 + 1d10"), 30);
  assert.equal(maxDamage("3d20"), 60);
  assert.equal(maxDamage("2d6 de dano"), 12);
  assert.equal(maxDamage("variável"), null);
  assert.equal(maxDamage(""), null);
});

test("tags vazias são descartadas e a cor padrão é cinza", () => {
  assert.deepEqual(cleanTags([{ title: " AA ", color: "", text: " ×2 " }, { title: " ", color: "gold", text: "x" }]), [{ title: "AA", color: "gray", text: "×2" }]);
});
