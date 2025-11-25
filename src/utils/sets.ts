import { Browser } from "puppeteer";
import { environment } from "../env";

export async function getSetLinks(browser: Browser): Promise<string[]> {
  const page = await browser.newPage();
  try {
    await page.goto(environment.setsListPageLink, {
      waitUntil: "domcontentloaded",
    });
    return await page.$$eval("a.set-logo-grid-item-set-name", (as) =>
      as.map((a) => (a as HTMLAnchorElement).href)
    );
  } finally {
    await page.close();
  }
}

export async function getSetCardsDetailLink(
  browser: Browser,
  link: string
): Promise<string[]> {
  const page = await browser.newPage();
  try {
    await page.goto(link, { waitUntil: "domcontentloaded" });
    return await page.$$eval("a.card-image-grid-item-link", (links) =>
      links.map((link) => link.href)
    );
  } finally {
    await page.close();
  }
}
