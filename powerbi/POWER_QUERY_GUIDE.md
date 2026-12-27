# Power Query Transformation Guide

1. In Power BI Desktop, use **Get Data -> Folder** and point to `data/synthetic/`.
2. Load all `dim_*.csv` and `fact_*.csv` files.
3. Promote headers, set `period` as Text (`YYYY-MM`), `calendar_date` as Date, and monetary columns (`amount_inr`, `net_sales_inr`) as Fixed Decimal Number.
4. Disable auto date/time in Power BI Options and mark `dim_date` as the official Date Table.
