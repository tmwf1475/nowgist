# Open items (2026-12-14)

## Waiting on someone else
- 就業保險法 amendment (passed 2026-11): the law database still says not in force, date undetermined (checked 2026-12-14). When the Executive Yuan announces the date, update `data/plans/laid-off.json`, `data/plans/birth.json`, the amendment notices on the three subsidies and the two tool pages. 性別平等工作法 has the same open date.
- Search Console: indexing is up to Google; check the Sitemaps and Pages reports after about a week.

## Data not collected yet (no readable official source found)
- County and city programmes outside the items already listed (most city law systems need a browser).
- 公保 old-age and death benefits, 軍人保險 retirement benefit, heavy diesel vehicle replacement.
- 青創貸款 (sme.gov.tw blocks automated fetches).
- The old-vehicle subsidy date "2027-01-10" mentioned earlier is unverified and not written.

## Known limits of the checker
- "很可能符合" only reflects the machine-checkable fields; manual checks are listed for the reader. Use `eligibility.confirmRequired` when those fields are only necessary conditions.
- `self-purchase-housing-loan-interest-subsidy` and `housing-repair-loan-interest-subsidy` answer "no" under 18, although the rule has a narrow exception for some care leavers.

## Small technical debt
- The annual-leave and severance pages load an 86 KB validation chunk.
- No test asserts a canonical link on every page type.

## Not scheduled
- A recurring drafting agent for subsidy data.
