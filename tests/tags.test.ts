import test from "node:test";
import assert from "node:assert/strict";
import { cleanTags } from "../src/lib/tags.ts";

test("tags vazias são descartadas e a cor padrão é cinza", () => {
  assert.deepEqual(cleanTags([{ title: " AA ", color: "", text: " ×2 " }, { title: " ", color: "gold", text: "x" }]), [{ title: "AA", color: "gray", text: "×2" }]);
});

import { tagLayout, diceFromTag } from "../src/lib/tags.ts";
test("barra: principal vira seção, subtag fica no grupo, sem definição fica fora", () => {
  const defs = [
    { title: "Equipamentos", parent: null, in_filter: true, color: "gold", sort_order: 0, builtin: "equipamento" },
    { title: "Arma", parent: "equipamento", in_filter: true, color: "wine", sort_order: 1 },
    { title: "Dano", parent: null, in_filter: false, color: "wine", sort_order: 2 },
    { title: "Raros", parent: null, in_filter: true, color: "gold", sort_order: 3 },
  ];
  const f = tagLayout(defs, [["equipamento", "Equipamentos"], ["pocao", "Poções"]]);
  assert.deepEqual(f.sections.map((s) => s.key), ["equipamento", "Raros", "pocao"]);
  assert.deepEqual(f.options.map((o) => o.join("|")), ["equipamento|Equipamentos|", "Arma|Arma|equipamento", "Raros|Raros|", "pocao|Poções|"]);
  const t = (title: string) => ({ title, color: "gray", text: "" });
  assert.equal(f.sectionOf("equipamento", [t("Raros")]), "Raros");
  assert.deepEqual(f.facet("equipamento", [t("Arma"), t("Dano"), t("Livre")]), ["equipamento", "Arma"]);
  assert.deepEqual(f.facet("pocao", []), ["pocao"]);
});

test("Dano e Mitigação das tags viram dados", () => {
  assert.deepEqual(diceFromTag([{ title: "Dano", color: "wine", text: "1d6 + 3" }], "Dano"), { count: 1, sides: 6 });
  assert.equal(diceFromTag([{ title: "Arma", color: "wine", text: "" }], "Dano"), null);
});
