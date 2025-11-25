import puppeteer, { Browser } from "puppeteer";
import * as fs from "node:fs";
import { environment } from "./env";
import { CardInfo } from "./interfaces/interfaces";
import { extractCardInfo } from "./utils/cards";

async function main(): Promise<void> {
  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: 180000,
  });

  const raw = await fs.promises.readFile(environment.errorsJsonPath, "utf-8");
  const errorLinksList = JSON.parse(raw);

  const cardsInfo: CardInfo[] = [];
  const errors: string[] = [];

  for (const link of errorLinksList) {
    const card = await extractCardInfo(link, browser, errors);
    if (card) cardsInfo.push(card);
  }

  await appendCards(cardsInfo);
  await browser.close();
}

async function appendCards(cards: CardInfo[]): Promise<void> {
  try {
    let existing: CardInfo[] = [];
    try {
      const raw = await fs.promises.readFile(
        environment.cardsJsonPath,
        "utf-8"
      );
      const parsed = JSON.parse(raw);
      existing = Array.isArray(parsed) ? parsed : [];
    } catch (err: any) {
      if (err.code !== "ENOENT") throw err;
    }

    const merged = [...existing, ...cards];
    await fs.promises.writeFile(
      environment.cardsJsonPath,
      JSON.stringify(merged, null, 2)
    );
  } catch (err) {
    console.log("ERROR al reprocesar las cartas fallidas ", err);
  }
}

main().catch((err) => console.error(err));
