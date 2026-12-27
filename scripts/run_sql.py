#!/usr/bin/env python3
"""Execute all SQL analytical scripts against DuckDB and print summary results."""

from __future__ import annotations

from pathlib import Path
import duckdb


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    db_path = root / "data" / "processed" / "budgetlens.duckdb"
    sql_dir = root / "sql"

    con = duckdb.connect(str(db_path))
    sql_files = sorted(sql_dir.glob("*.sql"))

    for sql_file in sql_files:
        query = sql_file.read_text(encoding="utf-8")
        print(f"\n=== Running {sql_file.name} ===")
        res = con.execute(query)
        if res.description is not None:
            df = res.fetchdf()
            print(f"Rows returned: {len(df)}")
            print(df.head(5).to_string(index=False))
        else:
            print("Executed DDL/schema statement.")

    con.close()
    print("\nAll SQL scripts executed successfully.")


if __name__ == "__main__":
    main()
