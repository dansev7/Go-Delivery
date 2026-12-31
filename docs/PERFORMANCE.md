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

## After the professional ordering milestone (29 December 2026)

95% within, in ms, same test. The machine was slower that day (the profile page, which did not change, went from 60 to 72), so compare with that in mind.

| Request | ms | Request | ms |
|---|---|---|---|
| Customer: my profile | 72 | Kitchen: sales, 30 days | 124 |
| Customer: restaurants | 176 | Kitchen: menu | 89 |
| Customer: my orders | 90 | Kitchen: reviews | 75 |
| Rider: deliveries waiting | 103 | Office: overview, 30 days | 1488 |
| Rider: my history | 121 | Office: money, 30 days (new) | 921 |
| Rider: earnings | 130 | Office: orders that need you | 200 |
| Kitchen: live orders | 86 | | |

No request failed. The test caught one mistake before release: history had gone to 319 ms because the query no longer matched its index. The two office pages add up a month of 200,000 orders and are slow only when 100 people open them at the same moment.

## After the smart platform milestone (30 December 2026)

95% within, in ms, same test. The profile page took 72 ms, as on the day before.

| Request | ms | Request | ms |
|---|---|---|---|
| Visitor: all restaurants (new) | 61 | Kitchen: live orders | 86 |
| Visitor: search in words (new) | 1062 | Kitchen: sales, 30 days | 118 |
| Customer: restaurants | 139 | Kitchen: insights, 30 days (new) | 815 |
| Customer: my orders | 80 | Kitchen: menu | 87 |
| Customer: dishes for you (new) | 402 | Kitchen: reviews | 78 |
| Customer: own habits (new) | 100 | Office: overview, 30 days | 1128 |
| Rider: deliveries waiting | 107 | Office: insights, 30 days (new) | 46 |
| Rider: my history | 106 | Office: money, 30 days | 739 |
| Rider: earnings | 127 | Office: orders that need you | 191 |

No request failed. The first version of two new pages was too slow: office insights took 8,749 ms, because every day was compared with every order, and dishes for you 1,290 ms, because every customer weighed the whole city. Days are now counted first, and the open menus are read once for everybody and kept for half a minute. Office insights are kept for a minute, so the 46 ms are mostly answers from memory.

## Faster search (31 December 2026)

A search with only a price fits thousands of dishes, and all of them were read in full to show 24. Now they are compared by a few columns, and only the ones that are shown are read in full. The answers stayed the same in a comparison of 22 searches.

| Request, 95% within, in ms | Before | After |
|---|---|---|
| Search by price ("under 300 birr") | 1011 | 452 |
| Search in words ("pizza place under 300 birr", new in the test) | not measured | 497 |

The row "search in words" in the table above was in fact a search by price: the words of the test were ones the search skips. The restaurants of the test are now open all day, because the result of some requests depended on the hour.
