import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney } from "../src/lib/money.ts";

test("caixa esconde unidades zeradas", () => {
  assert.equal(formatMoney({ ouro: 1, prata: 0, bronze: 7 }), "1 ouro · 7 bronzes");
  assert.equal(formatMoney({ grama: 30 }), "30 g de bronze");
  assert.equal(formatMoney({}), "");
  assert.equal(formatMoney(null), "");
});
