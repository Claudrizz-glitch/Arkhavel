import test from "node:test";
import assert from "node:assert/strict";
import { looseKg } from "../src/lib/mochila.ts";

test("peso dos itens soltos multiplica pela quantidade", () => {
  assert.equal(looseKg([{ id: "a", nome: "Corda", qtd: 2, kg: 1.5 }, { id: "b", nome: "Anel", qtd: 1, kg: 0 }]), 3);
  assert.equal(looseKg(undefined), 0);
});
