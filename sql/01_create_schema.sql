-- 01_create_schema.sql
-- Business Question: Initialize the DuckDB analytical star schema from processed Parquet files.
-- Input Tables: data/processed/*.parquet
-- Output: Materialized tables in DuckDB for all 8 dimensions and 9 facts.

CREATE OR REPLACE TABLE dim_date AS SELECT * FROM read_parquet('data/processed/dim_date.parquet');
CREATE OR REPLACE TABLE dim_market AS SELECT * FROM read_parquet('data/processed/dim_market.parquet');
CREATE OR REPLACE TABLE dim_product AS SELECT * FROM read_parquet('data/processed/dim_product.parquet');
CREATE OR REPLACE TABLE dim_customer AS SELECT * FROM read_parquet('data/processed/dim_customer.parquet');
CREATE OR REPLACE TABLE dim_department AS SELECT * FROM read_parquet('data/processed/dim_department.parquet');
CREATE OR REPLACE TABLE dim_cost_center AS SELECT * FROM read_parquet('data/processed/dim_cost_center.parquet');
CREATE OR REPLACE TABLE dim_account AS SELECT * FROM read_parquet('data/processed/dim_account.parquet');
CREATE OR REPLACE TABLE dim_scenario AS SELECT * FROM read_parquet('data/processed/dim_scenario.parquet');

CREATE OR REPLACE TABLE fact_fx_rates AS SELECT * FROM read_parquet('data/processed/fact_fx_rates.parquet');
CREATE OR REPLACE TABLE fact_sales AS SELECT * FROM read_parquet('data/processed/fact_sales.parquet');
CREATE OR REPLACE TABLE fact_financials AS SELECT * FROM read_parquet('data/processed/fact_financials.parquet');
CREATE OR REPLACE TABLE fact_budget AS SELECT * FROM read_parquet('data/processed/fact_budget.parquet');
CREATE OR REPLACE TABLE fact_headcount AS SELECT * FROM read_parquet('data/processed/fact_headcount.parquet');
CREATE OR REPLACE TABLE fact_trade_spend AS SELECT * FROM read_parquet('data/processed/fact_trade_spend.parquet');
CREATE OR REPLACE TABLE fact_forecast AS SELECT * FROM read_parquet('data/processed/fact_forecast.parquet');
CREATE OR REPLACE TABLE fact_capex AS SELECT * FROM read_parquet('data/processed/fact_capex.parquet');
CREATE OR REPLACE TABLE fact_business_events AS SELECT * FROM read_parquet('data/processed/fact_business_events.parquet');
