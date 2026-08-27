import { readFileSync } from "node:fs";
import { parseCsvText } from "../lib/parse/file";
import { appendPreset, recipeFromPresetIds } from "../lib/clean/catalog";
import { runPipeline } from "../lib/clean/pipeline";
import { scanGrid } from "../lib/detect/columns";
import { makeGrid } from "../lib/grid";

async function main() {
  const text = readFileSync("public/samples/messy-crm.csv", "utf8");
  const wb = await parseCsvText("messy-crm.csv", text);
  const grid = wb.sheets[0].grid;
  const scan = scanGrid(grid);
  let recipe = recipeFromPresetIds(["crm"]);
  recipe = appendPreset(recipe, "standardize-dates");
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

  console.log("fill-up, interpolate, area code, unpivot ok");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
