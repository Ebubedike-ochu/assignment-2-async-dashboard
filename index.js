// ============================================================
//  Assignment 2 — Async Data Dashboard
//  Demonstrates: async/await · Promise.all · error handling
// ============================================================

import { readFile } from "fs/promises";

// ── Helpers ─────────────────────────────────────────────────

/**
 * Reads and parses a local JSON file asynchronously.
 * Throws a descriptive error if the file is missing or malformed.
 */
async function loadJSON(filePath) {
  const raw = await readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

/** Returns the average of a numeric array (0 if empty). */
function average(nums) {
  if (nums.length === 0) return 0;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

/** Returns the top-N items from an array sorted by a key (desc). */
function topN(arr, key, n = 3) {
  return [...arr].sort((a, b) => b[key] - a[key]).slice(0, n);
}

/**
 * Groups array items by a string key and counts each group.
 * Uses reduce — per the assignment requirement.
 */
function countByCategory(arr, key) {
  return arr.reduce((acc, item) => {
    const category = item[key];
    acc[category] = (acc[category] ?? 0) + 1;
    return acc;
  }, {});
}

/**
 * Groups array items by a string key and sums a numeric field.
 * Uses reduce.
 */
function sumByCategory(arr, groupKey, sumKey) {
  return arr.reduce((acc, item) => {
    const category = item[groupKey];
    acc[category] = (acc[category] ?? 0) + item[sumKey];
    return acc;
  }, {});
}

// ── Print Utilities ──────────────────────────────────────────

const RESET  = "\x1b[0m";
const BOLD   = "\x1b[1m";
const CYAN   = "\x1b[36m";
const YELLOW = "\x1b[33m";
const GREEN  = "\x1b[32m";
const MAGENTA = "\x1b[35m";
const DIM    = "\x1b[2m";

function header(title) {
  const line = "═".repeat(56);
  console.log(`\n${CYAN}${BOLD}╔${line}╗`);
  console.log(`║  ${title.padEnd(54)}║`);
  console.log(`╚${line}╝${RESET}`);
}

function section(title) {
  console.log(`\n${YELLOW}${BOLD}▸ ${title}${RESET}`);
  console.log(DIM + "─".repeat(50) + RESET);
}

// ── Product Insights ─────────────────────────────────────────

function analyseProducts(products) {
  section("PRODUCTS — Top 3 by Sales");
  const best = topN(products, "sales", 3);
  console.table(
    best.map(({ name, category, sales, price, rating }) => ({
      Name: name,
      Category: category,
      "Sales Units": sales,
      "Price ($)": price.toFixed(2),
      "Rating ⭐": rating,
    }))
  );

  section("PRODUCTS — Average Price by Category");
  const categories = [...new Set(products.map((p) => p.category))];
  const avgByCategory = categories.map((cat) => {
    const items = products.filter((p) => p.category === cat);
    const avgPrice = average(items.map((p) => p.price));
    const avgRating = average(items.map((p) => p.rating));
    return {
      Category: cat,
      "Avg Price ($)": avgPrice.toFixed(2),
      "Avg Rating ⭐": avgRating.toFixed(2),
      "# Products": items.length,
    };
  });
  console.table(avgByCategory);

  section("PRODUCTS — Count by Category  (via reduce)");
  const countBycat = countByCategory(products, "category");
  console.table(
    Object.entries(countBycat).map(([Category, Count]) => ({ Category, Count }))
  );

  section("PRODUCTS — Overall Stats");
  const allPrices = products.map((p) => p.price);
  const allRatings = products.map((p) => p.rating);
  console.log(`  ${GREEN}Total products  :${RESET} ${products.length}`);
  console.log(
    `  ${GREEN}Avg price       :${RESET} $${average(allPrices).toFixed(2)}`
  );
  console.log(
    `  ${GREEN}Highest rated   :${RESET} ${
      topN(products, "rating", 1)[0].name
    } (${topN(products, "rating", 1)[0].rating}⭐)`
  );
  console.log(
    `  ${GREEN}Best seller     :${RESET} ${topN(products, "sales", 1)[0].name} (${
      topN(products, "sales", 1)[0].sales
    } units)`
  );
}

// ── User Insights ────────────────────────────────────────────

function analyseUsers(users) {
  section("USERS — Top 3 Spenders");
  const topSpenders = topN(users, "totalSpent", 3);
  console.table(
    topSpenders.map(({ name, region, plan, totalSpent, orders }) => ({
      Name: name,
      Region: region,
      Plan: plan,
      "Total Spent ($)": totalSpent.toFixed(2),
      Orders: orders,
    }))
  );

  section("USERS — Count by Plan  (via reduce)");
  const countByPlan = countByCategory(users, "plan");
  console.table(
    Object.entries(countByPlan).map(([Plan, Count]) => ({ Plan, Count }))
  );

  section("USERS — Revenue by Region  (via reduce)");
  const revenueByRegion = sumByCategory(users, "region", "totalSpent");
  console.table(
    Object.entries(revenueByRegion)
      .sort((a, b) => b[1] - a[1])
      .map(([Region, Revenue]) => ({
        Region,
        "Revenue ($)": Revenue.toFixed(2),
      }))
  );

  section("USERS — Overall Stats");
  const totalRevenue = users.reduce((s, u) => s + u.totalSpent, 0);
  const avgOrders = average(users.map((u) => u.orders));
  console.log(`  ${MAGENTA}Total users     :${RESET} ${users.length}`);
  console.log(`  ${MAGENTA}Total revenue   :${RESET} $${totalRevenue.toFixed(2)}`);
  console.log(`  ${MAGENTA}Avg orders/user :${RESET} ${avgOrders.toFixed(1)}`);
  console.log(
    `  ${MAGENTA}Top region      :${RESET} ${
      Object.entries(revenueByRegion).sort((a, b) => b[1] - a[1])[0][0]
    }`
  );
}

// ── Main ─────────────────────────────────────────────────────

async function main() {
  header("📊  ASYNC DATA DASHBOARD  —  Assignment 2");

  // ── 1. Load both files IN PARALLEL with Promise.all ──────
  console.log(`\n${DIM}Loading datasets in parallel...${RESET}`);

  const [products, users] = await Promise.all([
    loadJSON("./data/products.json"),
    loadJSON("./data/users.json"),
  ]);

  console.log(
    `${GREEN}✓ Loaded${RESET} products.json (${products.length} records) ` +
      `& users.json (${users.length} records)\n`
  );

  // ── 2. Compute & display insights ────────────────────────
  header("🛒  PRODUCT ANALYTICS");
  analyseProducts(products);

  header("👥  USER ANALYTICS");
  analyseUsers(users);

  // ── 3. Cross-dataset summary ──────────────────────────────
  header("📈  COMBINED SUMMARY");
  const totalRevenue = users.reduce((s, u) => s + u.totalSpent, 0);
  const topProduct = topN(products, "sales", 1)[0];
  const topUser = topN(users, "totalSpent", 1)[0];

  console.log(`\n  Total platform revenue : $${totalRevenue.toFixed(2)}`);
  console.log(`  Best-selling product   : ${topProduct.name} (${topProduct.sales} units)`);
  console.log(`  Highest-value customer : ${topUser.name} ($${topUser.totalSpent.toFixed(2)})`);
  console.log(`\n${DIM}Dashboard complete.${RESET}\n`);
}

// ── Run with top-level try/catch ──────────────────────────────

try {
  await main();
} catch (err) {
  // Friendly error messages for the two most common failure modes
  if (err.code === "ENOENT") {
    console.error(
      `\n❌  File not found: ${err.path}\n` +
        "    Make sure both data/products.json and data/users.json exist.\n"
    );
  } else if (err instanceof SyntaxError) {
    console.error(
      `\n❌  JSON parse error: ${err.message}\n` +
        "    Check that your JSON files contain valid JSON.\n"
    );
  } else {
    console.error(`\n❌  Unexpected error: ${err.message}\n`);
  }
  process.exit(1);
}