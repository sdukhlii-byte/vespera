# Vespera

Node 24. Run npm test and npm start. Railway uses the provided railway.json and PORT. Health probe GET /health. No build step. Deploy this directory at repository root.

The English quiz derives line geometry from the uploaded photo locally. Review uncertain lines before creating a reading. The date, time and place are used locally to calculate signs. Unknown time uses noon and omits the ascendant in the request. The free reading (insight.js) compares each palm line with a planet, runs in the browser and needs no API. Its PDF has 6 pages. The 22-page member PDF uses the same photo and reviewed line paths, with 17 generated chapters. Save it before leaving the tab. The server cannot reconstruct a lost photo or PDF. The email field is optional and is used to match a visitor with a purchase.

## Member configuration

Use one replica with a persistent Railway volume mounted at /data. Set DATA_DIR=/data and OPENAI_API_KEY. Keep all secrets in the service variables. ORDER_SECRET enables a separate legacy manual invoice endpoint and should be left unset for Whop.

For a private run set OPENAI_API_KEY and OWNER_REPORT_CODE (48 lowercase hex characters, generate locally with openssl rand -hex 24). Leave ORDER_SECRET and checkout URLs unset. Enter the owner code only in Member edition. One code binds to one set of inputs. Use one replica. With no DATA_DIR the cache is in memory and resets on process restart. Download the PDF before leaving and remove OWNER_REPORT_CODE after testing.

## Whop setup and release checks

The private Vespera Membership product and one hidden USD recurring variant are configured under Vespera (Ukraine), with zero stock. Keep inventory closed until launch checks pass. Initial charge 1.00, trial period 7 days, renewal 19.99, billing period 14 days, buy_now. No quantity selection or split payments. Use the Software app to issue licenses. Point its link to /member.html and explain that the quiz tab must stay open. Check the first charge, first renewal date, subsequent dates and returning customer treatment in the embedded checkout. Do not call the first week free.

Suggested listing copy

> Vespera Membership includes a personal 22-page English PDF each period with your own palm photo and birth chart, daily Moon position and illumination, a guided practice that rotates on Mondays and up to 90 days of chapter history while active. For symbolic entertainment and reflection. Requires an open palm photo, birth details and a modern browser. Your photo stays on your device. Save your PDF before closing the quiz. Enter the software license from Whop Orders in Member edition. New US customers 18+ in eligible states pay $1 now, then $19.99 after seven days and every 2 weeks until canceled. Prices include tax (Whop: Settings, Terms and tax, Inclusive). Cancel online in Whop Orders before renewal.

1. Before listing, confirm Whop and its payment partners accept this category and the seller account can receive payouts. Review US state and local eligibility, seller obligations and the public policies. Restrict checkout at the provider to approved US locations, excluding Pennsylvania pending legal review. The eligibility checkbox alone cannot enforce geography. Confirm no unexpected currency conversion.
2. Link /terms.html, /terms.html#refunds, /terms.html#cancel and /privacy.html. Configure checkout consent records, durable acknowledgement, billing notices, annual reminders and support. Check access, cancellation and revocation after refund. No mail is sent by this app.
3. Set WHOP_API_KEY (server-only Vespera account key with read access to variants and memberships). The Vespera product and variant IDs are built in. WHOP_PRODUCT_ID and WHOP_VARIANT_ID are optional overrides. Leave WHOP_SALES unset until checks pass. Use a persistent volume and one replica. Verify a test order from purchase through the Software key, PDF, library and cancellation. The app checks license status against Whop at every library login and book request, with no background webhook dependency.
4. Set WHOP_SALES=enabled only when ready. The checkout link must match the configured product and variant and pricing. Remove this flag to stop new checkout links here, then pause direct sales in Whop too. Preserve read credentials for existing customers.

Chapter text and derived numeric facts expire in 90 days for Whop and 30 days for private readings. Data deletion requests require operator action on the SQLite volume and any backups. Never log license keys. No photos, journal text or exact birth dates are stored by this service. The weekly practice recombines editorial prompts with questions from the user's latest book. It does not generate a fresh AI forecast each week.

Tests use local fixtures. Provider credentials and embedded checkout need separate verification.
Whop Elements shows wallet buttons (expressCheckout) on the paywall for the server-validated plan and opens the full Checkout element when the reader chooses a card. Both stay locked until the reader picks the plan tile, which carries the renewal terms. Do not prefill the buyer's email: Whop then asks for an emailed code. Whop writes "Total" where Apple expects the business name, and calls the paid first week a free trial. nameApplePay in public/quiz.js puts "Vespera" and "First 7 days" with the first price there. This is display only; the total stays as Whop sent it. This works only where Whop opens the sheet from our page. On current iPhones Whop opens it inside its own frame, so "Total" and "Free trial" stay until Whop changes them.

After payment Whop sends a buyer without a Whop account to its own page with an emailed code, and the page may never get onComplete. Set Redirect after checkout on the Whop variant to https://vesperalines.com/quiz-palm?paid=1. The browser also keeps the secret of each order it starts for 24 hours, and POST /api/claim with {"secrets":[…]} finds the paid one among the latest payments, so opening the site again in that browser opens the reading. The welcome email carries a member.html#access= link with the license key. Register every checkout hostname in Whop and verify the HTTPS Apple association route before testing Safari with a real Wallet. Check cancellation, bank authentication and successful return, then test a valid and revoked license. The return status only controls navigation. Never issue access from checkout parameters alone. The browser attaches the SHA-256 of a random secret to the order as metadata.vespera_claim. POST /api/claim takes the payment ID and the secret, reads the payment and membership from Whop, and returns the license key only for a paid, matching order less than 24 hours old. It needs payment:basic:read and member:basic:read on WHOP_API_KEY. If the match fails, the reader pastes the key by hand. A short-lived sessionStorage copy supports same-tab recovery. Keep the quiz and return URL on the same origin. The OpenAI client uses gpt-5.4-mini, store=false and records token counts and an estimated cost.

## Next readings

My Vespera links to /quiz-palm?again=1 with the key in the URL fragment. The quiz then restores the birth details from local storage, asks two questions and goes to the scan, with no price. member.js compares the two latest readings with palmShifts in today.js. The OpenAI prompt gets the previous measurements.

## Funnel page

/funnel.html shows how many visits reach each screen, by period and traffic source. funnel.mjs keeps daily totals in DATA_DIR/funnel.sqlite, with no visitor IDs. Set STATS_KEY (12 characters or more) to open the page. Counting works without it. Opening the page with the key stops counting visits from that browser. Days follow Madrid time. A new screen needs its name in funnel.mjs, a countScreen call and a label in public/funnel.js.

## Domain and support

Attach the chosen domain to the existing Railway service and publish the exact DNS records it supplies. Keep the existing hostname functional until all external links have migrated. The support mailbox must be configured at the mail provider separately. Publish its MX and DKIM records, maintain one SPF policy per sending domain, and verify alignment and DMARC with a round-trip test. Once support can receive and reply, set SUPPORT_EMAIL in Railway and deploy. This updates the library, privacy, terms and refund links. It does not configure outgoing mail or change Whop receipts. Update the external Whop listing and Software URL separately after verifying HTTPS.
