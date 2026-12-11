import test from "node:test";
import assert from "node:assert/strict";
import { reference } from "../engine/reference.js";

test("lipid panel labs (LDL, HDL, triglycerides) have LOINC codes, units, and age/sex values", () => {
  const male = reference({ age: 40, sex: "male" });
  const female = reference({ age: 40, sex: "female" });
  const child = reference({ age: 10, sex: "male" });

  for (const ref of [male, female, child]) {
    assert.equal(ref.ldl.unit, "mg/dL");
    assert.equal(ref.ldl.loinc, "13457-7");
    assert.ok(ref.ldl.mean > 0 && ref.ldl.sd > 0);

    assert.equal(ref.hdl.unit, "mg/dL");
    assert.equal(ref.hdl.loinc, "2085-9");
    assert.ok(ref.hdl.mean > 0 && ref.hdl.sd > 0);

    assert.equal(ref.triglycerides.unit, "mg/dL");
    assert.equal(ref.triglycerides.loinc, "2571-8");
    assert.ok(ref.triglycerides.mean > 0 && ref.triglycerides.sd > 0);
  }

  assert.ok(female.hdl.mean > male.hdl.mean);
  assert.ok(male.triglycerides.mean > female.triglycerides.mean);
  assert.ok(male.ldl.mean > child.ldl.mean);
});
