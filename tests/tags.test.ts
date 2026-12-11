import test from "node:test";
import assert from "node:assert/strict";
import { cleanTags } from "../src/lib/tags.ts";

test("tags vazias são descartadas e a cor padrão é cinza", () => {
  assert.deepEqual(cleanTags([{ title: " AA ", color: "", text: " ×2 " }, { title: " ", color: "gold", text: "x" }]), [{ title: "AA", color: "gray", text: "×2" }]);
});

import { tagFilter, diceFromTag } from "../src/lib/tags.ts";
test("filtro por tags: só as marcadas, com o pai das subtags e o tipo fixo", () => {
  const defs = [
    { title: "Arma", parent: "equipamento", in_filter: true, color: "wine", sort_order: 1 },
    { title: "Dano", parent: null, in_filter: false, color: "wine", sort_order: 2 },
    { title: "Corte", parent: "Arma", in_filter: true, color: "wine", sort_order: 3 },
  ];
  const f = tagFilter(defs, ["Arma", "Dano", "Corte", "Livre"], ["equipamento"]);
  assert.deepEqual(f.options.map((o) => o.join("|")), ["Arma|Arma|equipamento", "Corte|Corte|Arma", "Livre|Livre|"]);
  assert.deepEqual(f.facet([{ title: "Corte", color: "gray", text: "" }]), ["Corte", "Arma", "equipamento"]);
  assert.deepEqual(f.facet([{ title: "Dano", color: "gray", text: "1d6" }]), []);
});

test("Dano e Mitigação das tags viram dados", () => {
  assert.deepEqual(diceFromTag([{ title: "Dano", color: "wine", text: "1d6 + 3" }], "Dano"), { count: 1, sides: 6 });
  assert.equal(diceFromTag([{ title: "Arma", color: "wine", text: "" }], "Dano"), null);
});
