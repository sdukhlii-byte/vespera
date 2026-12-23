# Vespera

Node 24. Run npm test and npm start. Railway uses the provided railway.json and PORT. Health probe GET /health. No build step. Deploy this directory at repository root.

The English quiz derives line geometry from the uploaded photo locally. Review uncertain lines before creating a reading. The date, time and place are used locally to calculate signs. Unknown time uses noon and omits the ascendant in the request. The free 5-page PDF needs no API. The 22-page member PDF uses the same photo and reviewed line paths, with 17 generated chapters. Save it before leaving the tab. The server cannot reconstruct a lost photo or PDF. The email field is optional cover text only.

## Member configuration

Use one replica with a persistent Railway volume mounted at /data. Set DATA_DIR=/data, OPENAI_API_KEY and ORDER_SECRET (random private secret of at least 32 characters). Never put secrets in public files or checkout URLs. Without all three settings the service disables billing.

For a private run set OPENAI_API_KEY and OWNER_REPORT_CODE (48 lowercase hex characters, generate locally with openssl rand -hex 24). Leave ORDER_SECRET and checkout URLs unset. Enter the owner code only in Member edition. One code binds to one set of inputs. Use one replica. With no DATA_DIR the cache is in memory and resets on process restart. Download the PDF before leaving and remove OWNER_REPORT_CODE after testing.

The payment provider, recurring billing, cancellations, refunds, customer accounts and transactional email are not included. Do not enable checkout links until fulfillment is in place.

1. In a trusted billing backend verify the provider's signed event, payment status, product, amount and currency. Use a unique opaque invoice ID per eligible purchase or renewal.
2. From that backend POST /api/orders with Authorization: Bearer <ORDER_SECRET>, Content-Type: application/json and body {"orderId":"invoice-001"}. Repeated calls return the original code and expiry. Never expose this endpoint's credential to the client.
3. Deliver the returned code privately to the buyer. Keep the original quiz tab open during checkout. Enter the code in Member edition and create the book. A URL fragment #access=<code> can prefill a new quiz but will not restore a previous scan. Treat codes as private bearer credentials.
4. Only after end-to-end testing, set CHECKOUT_3, CHECKOUT_7 and/or CHECKOUT_14 to HTTPS checkout URLs. Match terms in public/quiz.js to actual pricing and renewal terms. Add your privacy, terms, support and cancellation links before selling.

POST /api/report accepts only numerical line metrics, signs, goal indices and preference flags with the reading code as bearer. Signed-in identity is not checked. The first valid request binds the code to its inputs. Keep the tab open. Identical successful requests reuse text for 30 days from order creation. Failed calls may incur provider costs on retry. SQLite clears text, fingerprint and code hourly after expiration and retains invoice IDs for deduplication. Restrict access to the volume and backups. No automatic revocation on refund.

OpenAI Responses API, gpt-5.4-mini, store=false. Logs include token counts and an estimated standard USD cost using 0.75/4.50 per million input/output tokens. Tests use a local response fixture. Test a real generation and review content before enabling sales. Palmistry and astrology are presented for reflection and entertainment.
