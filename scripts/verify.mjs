import { chromium } from "playwright-core";

const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const problems = [];
const note = (ok, message) => {
  console.log(`${ok ? "OK" : "FAIL"} ${message}`);
  if (!ok) problems.push(message);
};

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth };
  });
}

async function checkWidth(page, label) {
  const box = await overflow(page);
  note(box.scrollWidth <= box.clientWidth + 1, `${label} no horizontal scroll (${box.scrollWidth} <= ${box.clientWidth})`);
}

const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await desktop.goto(base, { waitUntil: "networkidle" });
note((await desktop.title()).includes("Fenske Equipment"), "desktop home title");
await desktop.screenshot({ path: "/tmp/fenske-home-desktop.png", fullPage: true });
await checkWidth(desktop, "desktop home");

await desktop.getByRole("link", { name: "Open the price sheet" }).click();
await desktop.waitForURL("**/inventory/**");
note((await desktop.locator(".price").first().innerText()).includes("$"), "desktop sheet shows a price");

await desktop.locator('select[name="category"]').selectOption("excavators");
await desktop.waitForTimeout(100);
const visibleCats = await desktop.locator(".ledger-row:visible").evaluateAll((rows) =>
  rows.map((row) => row.dataset.category),
);
note(visibleCats.length > 0 && visibleCats.every((cat) => cat === "excavators"), `desktop excavator filter (${visibleCats.length})`);
const hiddenBackhoe = await desktop.locator('[data-unit="FE-1544"]').isHidden();
note(hiddenBackhoe, "desktop backhoe hidden when excavators filtered");
const visiblePrice = await desktop.locator(".ledger-row:visible .price").first().innerText();
note(/^\$\d/.test(visiblePrice), `desktop filtered price ${visiblePrice}`);

await desktop.screenshot({ path: "/tmp/fenske-sheet-desktop.png", fullPage: false });
await checkWidth(desktop, "desktop sheet");

await desktop.locator(".ledger-row:visible .quote-link").first().click();
await desktop.waitForURL("**/quote/**");
await desktop.locator('input[name="name"]').fill("Ada Pell");
await desktop.locator('input[name="phone"]').fill("2085550199");
await desktop.locator('input[name="email"]').fill("ada@example.com");
await desktop.getByRole("button", { name: "Request a quote" }).click();
const success = desktop.locator("[data-quote-success]");
await success.waitFor({ state: "visible" });
const successText = await success.innerText();
note(successText.includes("counter sheet"), "desktop quote success");
note(/HY-\d{4}-\d{3}/.test(successText), "desktop quote reference");
note(successText.includes("FE-"), "desktop quote names the machine");
note(/Pacific|PST|PDT/.test(successText), "desktop quote uses Pacific time");
await desktop.screenshot({ path: "/tmp/fenske-quote-desktop.png", fullPage: false });

await desktop.goto(`${base}/finder/`, { waitUntil: "networkidle" });
await desktop.getByRole("button", { name: /Trenching/ }).click();
await desktop.getByRole("button", { name: /open commercial/i }).click();
await desktop.getByRole("button", { name: /\$60,000 to \$100,000/ }).click();
note((await desktop.locator(".result-list li").count()) > 0, "desktop finder returns machines");

await desktop.goto(`${base}/inventory/`, { waitUntil: "networkidle" });
await desktop.locator('[data-compare="FE-1842"]').click();
await desktop.locator('[data-compare="FE-1904"]').click();
await desktop.getByRole("link", { name: "Open the bench" }).click();
await desktop.waitForURL("**/compare/**");
note((await desktop.locator("table.compare-table").count()) === 1, "desktop compare table");

const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await phone.goto(base, { waitUntil: "networkidle" });
await phone.screenshot({ path: "/tmp/fenske-home-phone.png", fullPage: true });
await checkWidth(phone, "phone home");
const menu = phone.getByRole("button", { name: "Menu" });
await menu.click();
note((await menu.getAttribute("aria-expanded")) === "true", "phone menu opens");
await phone.locator("#site-nav").getByRole("link", { name: "Price sheet", exact: true }).click();
await phone.waitForURL("**/inventory/**");
await checkWidth(phone, "phone sheet");
await phone.locator('select[name="category"]').selectOption("lifts");
await phone.waitForTimeout(100);
const phoneCats = await phone.locator(".ledger-row:visible").evaluateAll((rows) => rows.map((row) => row.dataset.category));
note(phoneCats.length > 0 && phoneCats.every((cat) => cat === "lifts"), `phone lift filter (${phoneCats.length})`);
const phonePrice = await phone.locator(".ledger-row:visible .price").first().innerText();
note(/^\$\d/.test(phonePrice), `phone filtered price ${phonePrice}`);
await phone.screenshot({ path: "/tmp/fenske-sheet-phone.png", fullPage: false });

await phone.locator('input[name="q"]').fill("genie");
await phone.waitForTimeout(100);
const searchCount = await phone.locator(".ledger-row:visible").count();
note(searchCount === 1, `phone search genie (${searchCount})`);

await phone.goto(`${base}/equipment/fe-2704/`, { waitUntil: "networkidle" });
await checkWidth(phone, "phone detail");
await phone.locator('input[name="name"]').fill("Ned Cho");
await phone.locator('input[name="phone"]').fill("(208) 555-0172");
await phone.locator('input[name="email"]').fill("ned@example.com");
await phone.getByRole("button", { name: "Request a quote" }).click();
await phone.locator("[data-quote-success]").waitFor({ state: "visible" });
note((await phone.locator("[data-quote-success]").innerText()).includes("counter sheet"), "phone detail quote success");
await phone.screenshot({ path: "/tmp/fenske-quote-phone.png", fullPage: false });
await checkWidth(phone, "phone quote success");

await phone.locator('input[name="name"]').fill("x").catch(() => {});
await phone.getByRole("button", { name: "Start another request" }).click();
await phone.locator("[data-quote-form]").waitFor({ state: "visible" });
await phone.getByRole("button", { name: "Request a quote" }).click();
note(await phone.locator("[data-form-alert]").isVisible(), "phone empty quote shows an error");

await browser.close();
if (problems.length) {
  console.log(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log("\nAll checks passed");
