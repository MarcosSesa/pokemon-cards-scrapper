# Pokémon Cards Scraper 🃏

A lightweight Puppeteer-based web scraper that collects data from Pokémon card web pages.  
This script automates a headless browser, extracts card information, and optionally downloads related assets.

---

## 📌 Features

- Scrapes Pokémon card data using **Puppeteer**  
- Extracts fields such as:
  - Name  
  - Image URL  
  - Types  
  - Set / Expansion  
  - Rarity  
  - Stats or attributes (depending on source)  
- Saves the results in JSON/CSV (depending on your implementation)  
- Optionally downloads card images  
- Modular structure for extending or modifying the scraping logic

---

## 🚀 Getting Started

### Requirements

- Node.js 16+  
- npm or yarn

### Installation

1. Clone this repository:

   ```bash
   git clone https://github.com/MarcosSesa/pokemon-cards-scrapper.git
   cd pokemon-cards-scrapper
