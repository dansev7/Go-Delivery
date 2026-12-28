# Performance

Measured on 28 December 2026 with `node scripts/load-test.mjs`: 20,000 customers, 150 restaurants and 200,000 orders over a year, and 100 people asking at the same moment without a pause. Everything ran on one 4-core machine, so the numbers are for comparing versions, not a promise for a real server.

| Request | 95% within, before (ms) | after (ms) | Size before (KB) | after (KB) |
|---|---|---|---|---|
| Customer: my profile | 59 | 60 | 0.4 | 0.4 |
| Customer: restaurants | 122 | 129 | 63 | 1.6 |
| Customer: my orders | 54 | 69 | 7.8 | 0.9 |
| Rider: deliveries waiting | 77 | 85 | 20.6 | 1.5 |
| Rider: my history | 325 | 97 | 105 | 1.9 |
| Rider: earnings | 104 | 114 | 0.5 | 0.5 |
| Kitchen: live orders | 66 | 59 | 1 | 0.9 |
| Kitchen: sales, 30 days | 212 | 115 | 1.5 | 0.2 |
| Kitchen: menu | 496 | 81 | 8.3 | 0.5 |
| Kitchen: reviews | 215 | 67 | ? | 0.5 |
| Office: overview, 30 days | 6274 | 908 | 3.5 | 0.6 |
| Office: orders that need you | 141 | 143 | 42.5 | 2.9 |

"?" means the first restaurant asked for had no reviews, so the size says nothing; the test data was corrected afterwards. The two review rows are therefore not fully comparable.

What helped most: indexes in the order the lists are shown, looking only at unfinished orders for problems, counting once instead of per dish or per day, and compression. Compressing costs a few milliseconds on small answers, which is why some of them did not get faster; on a phone network the smaller size matters more.
