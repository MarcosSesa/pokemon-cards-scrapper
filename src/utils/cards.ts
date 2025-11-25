import { Browser } from "puppeteer";
import { CardInfo } from "../interfaces/interfaces";
import { environment } from "../env";
import { v7 as uuidv7 } from "uuid";
import fs from "node:fs";
import { log } from "node:console";

/**
 * Extracts structured metadata for a single card from its detail page and downloads its image.
 *
 * This helper navigates to the provided card detail URL, scrapes multiple DOM elements,
 * persists the card image to disk, and returns a normalized `CardInfo` object. It implements
 * a retry mechanism controlled by `environment.maxRetriesAttempts`, creating a fresh page
 * for each attempt to avoid state leakage.
 *
 * Data collected:
 * - id (UUID v7 generated locally)
 * - name (card title)
 * - illustrator (may be null if not present)
 * - rarity (may be null if not present)
 * - cardType (classification, may be null)
 * - number (set / collector number, may be null)
 * - expansionName (string, empty if selector missing)
 * - expansionCode (may be null)
 *
 * Side effects:
 * - Writes the card image as JPEG to: `${environment.imagesFolderPath}${id}.jpg`
 * - Mutates the `errors` array by pushing the `link` if all retry attempts fail.
 * - Logs progress and errors to the console.
 *
 * Reliability considerations:
 * - Each attempt creates and closes a new page to mitigate transient failures.
 * - All selector evaluations use defensive optional chaining; missing elements yield null/empty values.
 * - Image write failures are caught and logged without aborting the extraction.
 *
 * Performance considerations:
 * - Repeated `page.goto` calls (one for the card page, one for the image) per attempt.
 * - If many images are large, disk I/O could become a bottleneck; consider queueing or concurrency limits externally.
 *
 * Error handling:
 * - Any thrown exception during scraping causes a retry (up to max attempts).
 * - On final failure, the `link` is appended to the provided `errors` collection.
 *
 * @param link Absolute URL of the card detail page to scrape.
 * @param browser An active Puppeteer `Browser` instance used to open new pages. The caller manages its lifecycle.
 * @param errors A mutable string array collecting failed URLs; this function pushes `link` after the final failed attempt.
 * @returns A `Promise` resolving to a `CardInfo` object with extracted fields, or `null` if all attempts fail.
 * @throws Propagates unexpected filesystem errors only if they occur outside the internal `.catch` used for image saving (rare). Network / DOM errors are swallowed and retried.
 *
 *
 * @see CardInfo Interface describing the returned card metadata shape (must be defined elsewhere).
 */
export async function extractCardInfo(
  link: string,
  browser: Browser,
  errors: string[]
): Promise<CardInfo | null> {
  for (let attempt = 1; attempt <= environment.maxRetriesAttempts; attempt++) {
    const page = await browser.newPage();

    try {
      await page.goto(link, { waitUntil: "domcontentloaded", timeout: 60000 });

      // CARD ID

      const id = uuidv7({});

      // CARD NAME

      const name = await page.$eval(
        "#card-info-title > a",
        (el) => el.textContent?.trim() ?? ""
      );

      // ILLUSTRATOR

      const illustrator = await page.$$eval(
        "span.card-info-footer-item-text-part > a",
        (els) =>
          els
            .find((el) => el.href.includes("illustrator"))
            ?.textContent?.trim() ?? null
      );

      // RARITY

      const rarity = await page.$$eval(
        "div.card-info-footer-item-text > a",
        (els) =>
          els.find((el) => el.href.includes("rarities"))?.textContent?.trim() ??
          null
      );

      // CARD TYPE

      const cardType = await page.$eval(
        "span.card-type-container",
        (el) => el.textContent?.trim() ?? null
      );

      // CARD NUMBER

      const number = await page.$$eval(".card-info-footer-item", (items) => {
        const item = items.find(
          (it) =>
            it
              .querySelector(".card-info-footer-item-title")
              ?.textContent.trim() === "Card number"
        );

        return (
          item
            ?.querySelector(".card-info-footer-item-text-part")
            ?.textContent.trim() || null
        );
      });

      // CARD EXPANSION NAME

      const expansionName = await page.$eval(
        "#card-info-footer-item-text-part-expansion-name",
        (el) => el.textContent ?? ""
      );

      // CARD EXPANSION CODE

      const element = await page.$(
        "#card-info-footer-item-text-part-expansion-code"
      );
      const expansionCode = element
        ? await page.evaluate((el) => el.textContent?.trim() ?? null, element)
        : null;

      // CARD IMAGE DOWNLOAD

      const cardImage = await page.$eval(
        "#card-image-container > img",
        (img) => img.src
      );

      const imageResp = await page.goto(cardImage);
      if (imageResp) {
        const buffer = await imageResp.buffer();
        await fs.promises
          .writeFile(`${environment.imagesFolderPath}${id}.jpg`, buffer)
          .catch((err) => console.log(`ERROR saving image ${cardImage}`, err));
      }

      await page.close();

      console.log(
        `Extracted card info: ${name} (${id}) (${expansionName}) (${expansionCode})`
      );

      return {
        id,
        name,
        rarity,
        cardType,
        illustrator,
        number,
        expansionName,
        expansionCode,
      };
    } catch (error) {
      if (attempt === environment.maxRetriesAttempts) errors.push(link);
      console.log(
        `Error extracting card info from ${link} (Attempt ${attempt}):`,
        error
      );
    } finally {
      if (!page.isClosed()) {
        await page.close();
      }
    }
  }

  return null;
}
