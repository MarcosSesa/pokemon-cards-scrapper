import puppeteer, { Browser } from "puppeteer";
import * as fs from "node:fs";
import { environment } from "./env";
import { CardInfo } from "./interfaces/interfaces";
import { extractCardInfo } from "./utils/cards";
import { log } from "node:console";
import { getSetLinks, getSetCardsDetailLink } from "./utils/sets";

async function main(): Promise<void> {
  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: 180000,
  });

  const setLinks = await getSetLinks(browser);

  const setCardsDetailLinks: string[] = [];

  for (const link of setLinks) {
    const links = await getSetCardsDetailLink(browser, link);
    setCardsDetailLinks.push(...links);
  }

  const cardsInfo: CardInfo[] = [];
  const errors: string[] = [];

  for (const link of setCardsDetailLinks) {
    const card = await extractCardInfo(link, browser, errors);
    if (card) cardsInfo.push(card);
  }

  fs.writeFile(
    environment.cardsJsonPath,
    JSON.stringify(cardsInfo, null, 2),
    (err) => {
      if (err) console.log("ERROR WHEN WRITING CARDS JSON", err);
    }
  );
  fs.writeFile(
    environment.errorsJsonPath,
    JSON.stringify(errors, null, 2),
    (err) => {
      if (err) console.log("ERROR WHEN WRITING CARDS JSON", err);
    }
  );

  console.log(`Extracted info for ${cardsInfo.length} cards.`);
  await browser.close();
}

main().catch((err) => console.error(err));
