# Eldum — local Windows prototype v0.1

A private personal recipe planner, built for a household that cooks the full original recipe and plans leftover days. No accounts, API keys, subscriptions, npm downloads or cloud hosting.

## First run on Windows

1. Install Node.js **24 LTS** for Windows from https://nodejs.org/en/download (this app uses its built-in SQLite module). Use the Windows .msi installer matching your computer, normally x64. Leave the default installation options selected.
2. Extract the ZIP into a normal writable folder such as Documents\MyKitchen. Do not run a .bat from inside the ZIP.
3. Open the extracted MyKitchen folder and double-click **START-WINDOWS.bat**.
4. In a few seconds your browser should open http://localhost:3000 . If not, enter that address manually. Keep the command window open while using the app.
5. Press Ctrl+C in the command window to stop the server; launch the same file next time.

If a security prompt appears, review the included source and only run software you trust. You can avoid the launcher entirely: open the folder in File Explorer, type `cmd` in the address bar and press Enter, then run `node server.js`. Git and VS Code are optional for development. You do **not** need to run npm install.

### Phone on home Wi-Fi (optional)

Stop the desktop-only server first. Double-click START-HOME-WIFI.bat and review the warning. The command window will list candidate addresses (e.g. http://192.168.1.25:3000). Open the correct address on your phone on the same trusted home Wi-Fi. If Windows Firewall prompts, allow access on **private networks only** when you trust the network; do not permit public access.

There is no account management: anyone on that network who can reach the app can view or change it. Do not forward ports or expose the app on the public internet. Your PC must remain running. Refresh after making changes elsewhere; a conflicting write is rejected to avoid silently losing data. Stop this mode before leaving your home Wi-Fi. Export the shopping list as a text file before leaving for the supermarket; the app itself does not currently work offline away from the PC.

## First test

- Open the Home screen. Three clearly marked synthetic sample recipes and a sample week help you test the flow.
- In Planner, choose a recipe for a cooking day or select Leftovers. The list counts each cooking day once, using original quantities; leftover days never add ingredients.
- Go to Shopping; check items off, add an extra item or export the list as a .txt.
- Add butter, pasta, or a staple in Pantry and observe the shopping list update. Only matching canonical ingredient names and units are deducted. Pantry is manually maintained; shopping checks/cooking do not adjust stock automatically.
- Remove the samples from Home when you are ready.

## Real recipe sources

In Recipes > Discover recipes, you can refresh each website's catalogue separately. This retrieves the public recipe/post sitemap and stores **candidate URL-derived titles and links**; the titles may not have accents or original punctuation and not all post links are actually recipes. No bulk ingredient crawl. Search saved recipes by title, source or ingredients; search discovered links by title/slug, with a limited Icelandic/English alias expansion.

Import a candidate or use Import recipe and paste a public recipe URL from:
- https://www.gottimatinn.is/
- https://www.lordlucy.com/
- https://www.theburntbuttertable.com/recipes/

Personal import is user-triggered, rate-limited and checks robots.txt. Review each website's access terms before use; robots allowance is not a licence. The importer extracts publicly visible ingredient facts/servings and includes attribution and the original URL. It does not log in, bypass membership, store cooking instructions, or copy photos. Use the original recipe page to cook. If extraction fails, add the title, link and ingredients manually. Source sites may change their markup or access rules.

In the review screen correct ingredient names or quantities, including unrecognised Icelandic brands, preparation variants, packs, ranges and amounts to taste. Leave an unknown quantity blank; it will be shown as "As needed." Original lines are preserved. The dictionary is limited, not a full translation service. No conversions across weight/volume or between tablespoons, teaspoons and cups because measurement standards can vary; g/kg and ml/dl/l are safely standardised. Pantry stock uses the displayed standard units. Original quantities are not portion-scaled.

## Data and backup

On first launch, `data/kitchen.sqlite` is created next to the application. Close the server before copying the **whole data folder** (database and SQLite sidecars if present) to a safe location. To restore, stop the server and replace the data folder with your backup. Treat that folder as personal data.

The zip ships with no personal database; your data is created locally. The app uses the computer's local date to choose the current Monday-based week.

## Technical implementation and testing

- Node.js 24+ native HTTP server and native SQLite, no third-party dependencies
- Responsive plain HTML, CSS and JavaScript; one SQLite row stores app state with optimistic versioning for this prototype
- Local catalogue and in-browser search, no search API; no AI API or external font/icon dependency
- Structured Schema.org recipe extraction plus Lord Lucy's visible blog paragraph fallback
- Unit tests: run `npm test` (no install needed), or `node --test tests/*.test.js`
- Tested public example imports from all three websites, recipe sitemap discovery from all three and automated ingredient, meal-planning, pantry and persistence tests in the development environment.
- Windows launchers, phone Wi-Fi access and complete visual browser interactions still require testing on your devices. This is an initial prototype, not yet a production-ready or internet-facing service.
