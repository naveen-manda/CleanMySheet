import { readFileSync } from "node:fs";
import { parseCsvText } from "../lib/parse/file";
import { appendPreset, recipeFromPresetIds } from "../lib/clean/catalog";
import { runPipeline } from "../lib/clean/pipeline";
import { scanGrid } from "../lib/detect/columns";
import { makeGrid } from "../lib/grid";
import { defaultIssueSelected } from "../lib/intent";
import { findExactDupes } from "../lib/clean/dedup";
import { matchRecipeHeaders } from "../lib/recipe-map";

async function main() {
  const text = readFileSync("public/samples/messy-crm.csv", "utf8");
  const wb = await parseCsvText("messy-crm.csv", text);
  const grid = wb.sheets[0].grid;
  const scan = scanGrid(grid);
  let recipe = recipeFromPresetIds(["crm"]);
  recipe = appendPreset(recipe, "standardize-dates");
  recipe = appendPreset(recipe, "clean-numbers");
  const result = runPipeline({
    original: grid,
    steps: recipe,
    locks: grid.columns.filter((c) => c.name === "id").map((c) => c.id),
    fuzzyAccepted: {},
  });
  console.log(
    JSON.stringify(
      {
        rowsIn: result.stats.rowsIn,
        rowsOut: result.stats.rowsOut,
        byOp: result.stats.byOp,
        issues: scan.issues.map((i) => `${i.count} ${i.label}`),
        columns: result.grid.columns.map((c) => c.name),
        sample: result.grid.rows[0]?.values,
      },
      null,
      2
    )
  );
  if ((result.stats.byOp.dedupExact ?? 0) < 1) throw new Error("expected exact dupes removed");
  if ((result.stats.byOp.splitNames ?? 0) < 1) throw new Error("expected names split");
  if ((result.stats.byOp.email ?? 0) < 1) throw new Error("expected emails normalized");
  const phoneIssue = scan.issues.find((i) => i.id === "phone");
  if (phoneIssue?.presetId !== "phone-international") {
    throw new Error(`scan should recommend phone-international, got ${phoneIssue?.presetId}`);
  }
  const buckets = new Set(scan.issues.map((i) => i.bucket));
  if (!buckets.has("safe") || !buckets.has("review")) {
    throw new Error(`expected safe and review buckets, got ${[...buckets].join(",")}`);
  }
  for (const issue of scan.issues) {
    if (!issue.examples) throw new Error(`issue ${issue.id} missing examples`);
  }
  const financeSel = defaultIssueSelected(scan.issues, "finance", null);
  if (financeSel.fuzzy) throw new Error("finance pack must not enable fuzzy");
  const crmSel = defaultIssueSelected(scan.issues, "crm", null);
  if (scan.issues.some((i) => i.id === "fuzzy") && !crmSel.fuzzy) {
    throw new Error("crm pack should pre-check fuzzy review");
  }

  const fillGrid = makeGrid(
    ["month", "amount"],
    [
      ["Jan", "1.234,50"],
      [null, null],
      ["Mar", "2.000,00"],
    ]
  );
  const fillResult = runPipeline({
    original: fillGrid,
    steps: recipeFromPresetIds(["eu-numbers", "fill-down"]),
    locks: [],
    fuzzyAccepted: {},
  });
  const filled = fillResult.grid.rows[1].values;
  if (filled[fillGrid.columns[0].id] !== "Jan") throw new Error("expected fill-down on month");
  if (filled[fillGrid.columns[1].id] !== 1234.5) throw new Error("expected EU number parse");
  console.log("fill-down + EU numbers ok", filled);

  const upGrid = makeGrid(
    ["month", "amount"],
    [
      [null, null],
      ["Feb", 2],
    ]
  );
  const up = runPipeline({
    original: upGrid,
    steps: recipeFromPresetIds(["fill-up"]),
    locks: [],
    fuzzyAccepted: {},
  });
  if (up.grid.rows[0].values[upGrid.columns[0].id] !== "Feb") throw new Error("expected fill-up");

  const interpGrid = makeGrid(
    ["n"],
    [[1], [null], [3]]
  );
  const interp = runPipeline({
    original: interpGrid,
    steps: recipeFromPresetIds(["interpolate"]),
    locks: [],
    fuzzyAccepted: {},
  });
  if (interp.grid.rows[1].values[interpGrid.columns[0].id] !== 2) {
    throw new Error(`expected interpolate 2 got ${interp.grid.rows[1].values[interpGrid.columns[0].id]}`);
  }

  const phoneGrid = makeGrid(["phone"], [["(415) 555-0100"]]);
  const area = runPipeline({
    original: phoneGrid,
    steps: recipeFromPresetIds(["extract-area-code"]),
    locks: [],
    fuzzyAccepted: {},
  });
  const areaCol = area.grid.columns.find((c) => c.name === "Area Code");
  if (!areaCol || area.grid.rows[0].values[areaCol.id] !== "415") throw new Error("expected area code 415");

  const wide = makeGrid(
    ["id", "jan", "feb"],
    [["a", 1, 2]]
  );
  const long = runPipeline({
    original: wide,
    steps: recipeFromPresetIds(["unpivot"]),
    locks: [wide.columns[0].id],
    fuzzyAccepted: {},
  });
  if (long.grid.rows.length !== 2) throw new Error(`expected 2 unpivot rows got ${long.grid.rows.length}`);

  const indiaPhones = makeGrid(["phone"], [["+91 98765 43210"], ["9876543210"], ["0091 98765 43210"]]);
  const indiaFmt = runPipeline({
    original: indiaPhones,
    steps: recipeFromPresetIds(["phone-international"]),
    locks: [],
    fuzzyAccepted: {},
  });
  const indiaCol = indiaPhones.columns[0].id;
  for (const row of indiaFmt.grid.rows) {
    const v = String(row.values[indiaCol]);
    if (/\(\d{3}\)/.test(v) || v.includes("(987)")) {
      throw new Error(`Indian mobile NANP-formatted: ${v}`);
    }
    if (!v.includes("91") || !v.includes("98765")) {
      throw new Error(`expected international Indian mobile, got ${v}`);
    }
  }

  const dmyDates = makeGrid(["signup_date"], [["14/03/2022"], ["15/03/2022"], ["03/04/2022"]]);
  const dmy = runPipeline({
    original: dmyDates,
    steps: recipeFromPresetIds(["standardize-dates"]),
    locks: [],
    fuzzyAccepted: {},
  });
  const dCol = dmyDates.columns[0].id;
  if (dmy.grid.rows[0].values[dCol] !== "2022-03-14") {
    throw new Error(`expected 2022-03-14 got ${dmy.grid.rows[0].values[dCol]}`);
  }
  if (dmy.grid.rows[2].values[dCol] !== "2022-04-03") {
    throw new Error(`expected DMY 03/04/2022 → 2022-04-03 got ${dmy.grid.rows[2].values[dCol]}`);
  }

  const ambDates = makeGrid(["d"], [["03/04/2022"], ["05/06/2021"]]);
  const amb = runPipeline({
    original: ambDates,
    steps: recipeFromPresetIds(["standardize-dates"]),
    locks: [],
    fuzzyAccepted: {},
  });
  if (amb.grid.rows[0].values[ambDates.columns[0].id] !== "03/04/2022") {
    throw new Error(`ambiguous date should stay, got ${amb.grid.rows[0].values[ambDates.columns[0].id]}`);
  }

  const inrGrid = makeGrid(["amount"], [["₹1,23,456.78"], ["Rs. 12,34,567.90"], ["1.234,56"]]);
  const inr = runPipeline({
    original: inrGrid,
    steps: recipeFromPresetIds(["clean-numbers"]),
    locks: [],
    fuzzyAccepted: {},
  });
  const nCol = inrGrid.columns[0].id;
  if (inr.grid.rows[0].values[nCol] !== 123456.78) {
    throw new Error(`expected 123456.78 got ${inr.grid.rows[0].values[nCol]}`);
  }
  if (inr.grid.rows[1].values[nCol] !== 1234567.9) {
    throw new Error(`expected 1234567.9 got ${inr.grid.rows[1].values[nCol]}`);
  }
  if (inr.grid.rows[2].values[nCol] !== 1234.56) {
    throw new Error(`expected EU 1234.56 got ${inr.grid.rows[2].values[nCol]}`);
  }

  const aadhaar = makeGrid(["aadhaar"], [["2345 6789 0123"]]);
  const aadhaarOut = runPipeline({
    original: aadhaar,
    steps: recipeFromPresetIds(["phone-international"]),
    locks: [],
    fuzzyAccepted: {},
  });
  if (aadhaarOut.grid.rows[0].values[aadhaar.columns[0].id] !== "2345 6789 0123") {
    throw new Error("aadhaar column should not be formatted as a phone");
  }

  const phoneCol = result.grid.columns.find((c) => c.name.toLowerCase() === "phone");
  const emailCol = result.grid.columns.find((c) => c.name.toLowerCase() === "email");
  if (!phoneCol || !emailCol) throw new Error("expected phone and email columns on CRM sample");
  const vikram = result.grid.rows.find((r) => String(r.values[emailCol.id]).includes("vikram.mehta"));
  const ananya = result.grid.rows.find((r) => String(r.values[emailCol.id]).includes("ananya.iyer"));
  if (!vikram || !ananya) throw new Error("expected India sample rows in cleaned CRM");
  for (const row of [vikram, ananya]) {
    const v = String(row.values[phoneCol.id]);
    if (/\(\d{3}\)/.test(v) || v.includes("(987)")) {
      throw new Error(`CRM Indian mobile NANP-formatted: ${v}`);
    }
    if (!v.includes("91")) throw new Error(`CRM Indian mobile missing country code: ${v}`);
  }
  const amountCol = result.grid.columns.find((c) => c.name.toLowerCase() === "amount");
  if (!amountCol) throw new Error("expected amount column on CRM sample");
  if (ananya.values[amountCol.id] !== 123456.78) {
    throw new Error(`expected Ananya ₹ amount 123456.78 got ${ananya.values[amountCol.id]}`);
  }
  if (vikram.values[amountCol.id] !== 1234567.9) {
    throw new Error(`expected Vikram Rs amount 1234567.9 got ${vikram.values[amountCol.id]}`);
  }
  const claireAmt = result.grid.rows.find((r) => String(r.values[emailCol.id]).includes("claire.dubois"));
  if (!claireAmt) throw new Error("expected France sample row in cleaned CRM");
  if (claireAmt.values[amountCol.id] !== 1234.56) {
    throw new Error(`expected Claire EU amount 1234.56 got ${claireAmt.values[amountCol.id]}`);
  }
  const dateCol = result.grid.columns.find((c) => c.name.toLowerCase() === "signup_date");
  if (!dateCol) throw new Error("expected signup_date column");
  if (ananya.values[dateCol.id] !== "2022-03-14") {
    throw new Error(`expected Ananya date 2022-03-14 got ${ananya.values[dateCol.id]}`);
  }

  console.log("fill-up, interpolate, area code, unpivot, worldwide phones/dates/numbers ok");

  const keepGrid = makeGrid(["k", "n"], [["a", 1], ["a", 2]]);
  const keepCol = keepGrid.columns[0].id;
  const dropFirst = findExactDupes(keepGrid, [keepCol], { keep: "last" });
  if (dropFirst[0] !== keepGrid.rows[0].id) {
    throw new Error("keep last should drop the first duplicate");
  }
  const mapped = matchRecipeHeaders(["Email", "Name"], ["email", "phone"]);
  if (mapped.matched !== 1 || mapped.total !== 2) {
    throw new Error(`expected partial recipe map 1/2 got ${mapped.matched}/${mapped.total}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
