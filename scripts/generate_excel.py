#!/usr/bin/env python3
"""Generate the 14-sheet formula-driven BudgetLens_Financial_Model.xlsx workbook."""

from __future__ import annotations

from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
import pandas as pd


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    proc = root / "data" / "processed"
    out_path = root / "public" / "downloads" / "BudgetLens_Financial_Model.xlsx"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    fin = pd.read_parquet(proc / "fact_financials.parquet")
    acc = pd.read_parquet(proc / "dim_account.parquet")
    dept = pd.read_parquet(proc / "dim_department.parquet")
    mkt = pd.read_parquet(proc / "dim_market.parquet")
    dates = pd.read_parquet(proc / "dim_date.parquet")

    wb = openpyxl.Workbook()
    wb.remove(wb.active)

    # Financial modelling colour conventions
    f_header = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    f_title = Font(name="Calibri", size=14, bold=True, color="10233F")
    f_input = Font(name="Calibri", size=10, color="0000FF")   # Blue = hardcoded input
    f_formula = Font(name="Calibri", size=10, color="000000") # Black = formula
    f_link = Font(name="Calibri", size=10, color="008000")    # Green = cross-sheet link
    fill_navy = PatternFill("solid", fgColor="10233F")
    fill_sub = PatternFill("solid", fgColor="E2E8F0")
    num_fmt = '#,##0;(#,##0);"-"'
    pct_fmt = "0.0%"

    def style_header(ws, row_idx: int, ncols: int) -> None:
        for c in range(1, ncols + 1):
            cell = ws.cell(row=row_idx, column=c)
            cell.font = f_header
            cell.fill = fill_navy
            cell.alignment = Alignment(horizontal="center", vertical="center")

    # 1. Read Me
    ws = wb.create_sheet("Read Me")
    ws["A1"] = "BudgetLens — Enterprise FP&A Financial Model (Aurevia Consumer Products)"
    ws["A1"].font = f_title
    ws["A3"] = "Colour Legend"
    ws["A3"].font = Font(bold=True)
    ws["A4"] = "Blue Text: Hardcoded Input Assumptions"
    ws["A4"].font = f_input
    ws["A5"] = "Black Text: Formulas within Sheet"
    ws["A5"].font = f_formula
    ws["A6"] = "Green Text: Cross-Sheet Links"
    ws["A6"].font = f_link
    ws["A8"] = "Cut-off Period: 2026-09 (Jan-Sep 2026 Actuals, Oct-Dec 2026 Forecast)"
    ws.column_dimensions["A"].width = 65

    # 2. Assumptions
    ws = wb.create_sheet("Assumptions")
    ws["A1"] = "Key Planning & Scenario Assumptions (FY 2026)"
    ws["A1"].font = f_title
    assump = [
        ("Parameter", "Base Case", "Upside Case", "Downside Case"),
        ("Q4 Volume Growth %", 0.0, 0.06, -0.06),
        ("Q4 Price Change %", 0.0, 0.025, -0.015),
        ("Raw Material Inflation %", 0.0, -0.02, 0.07),
        ("Effective Tax Rate %", 0.252, 0.252, 0.252),
    ]
    for r_idx, row in enumerate(assump, start=3):
        for c_idx, val in enumerate(row, start=1):
            cell = ws.cell(row=r_idx, column=c_idx, value=val)
            if r_idx > 3 and c_idx > 1:
                cell.font = f_input
                cell.number_format = pct_fmt
    style_header(ws, 3, 4)

    # 3. Calendar
    ws = wb.create_sheet("Calendar")
    ws.append(["Period", "Fiscal Year", "Quarter", "Month", "Closed?"])
    style_header(ws, 1, 5)
    for _, r in dates.iterrows():
        ws.append([r["fiscal_period"], int(r["fiscal_year"]), r["quarter"], r["month_name"], "Yes" if r["is_closed_period"] else "No"])

    # 4. Historical Actuals (Consolidated Monthly by Account for 2025-2026)
    act_agg = fin[(fin["scenario_id"].isin(["ACT", "FCST"])) & (fin["period"] >= "2025-01") & (fin["period"] <= "2026-12")].groupby(
        ["period", "account_id"], as_index=False
    )["amount_inr"].sum()
    ws = wb.create_sheet("Historical Actuals")
    ws.append(["Period", "Account_ID", "Amount_INR"])
    style_header(ws, 1, 3)
    for _, r in act_agg.iterrows():
        ws.append([r["period"], r["account_id"], round(float(r["amount_inr"]), 2)])
        ws.cell(row=ws.max_row, column=3).number_format = num_fmt
        ws.cell(row=ws.max_row, column=3).font = f_input

    # 5. Approved Budget
    bud_agg = fin[(fin["scenario_id"] == "BUD") & (fin["period"] >= "2026-01") & (fin["period"] <= "2026-12")].groupby(
        ["period", "account_id"], as_index=False
    )["amount_inr"].sum()
    ws = wb.create_sheet("Approved Budget")
    ws.append(["Period", "Account_ID", "Budget_INR"])
    style_header(ws, 1, 3)
    for _, r in bud_agg.iterrows():
        ws.append([r["period"], r["account_id"], round(float(r["amount_inr"]), 2)])
        ws.cell(row=ws.max_row, column=3).number_format = num_fmt
        ws.cell(row=ws.max_row, column=3).font = f_input

    # 6. Management P&L (YTD 2026 Actual vs Budget using SUMIFS!)
    ws = wb.create_sheet("Management P&L")
    ws["A1"] = "Aurevia Consumer Products — YTD Sep 2026 Management P&L (INR)"
    ws["A1"].font = f_title
    ws.append(["Account_ID", "Line Item", "YTD Actual (INR)", "YTD Budget (INR)", "Variance (INR)", "Variance %"])
    style_header(ws, 2, 6)
    pnl_lines = [
        ("ACC-4010", "Gross Sales"),
        ("ACC-4110", "Less: Sales Returns"),
        ("ACC-4120", "Less: Trade Discounts"),
        ("ACC-4130", "Less: Promotional Discounts"),
        ("ACC-4140", "Less: Customer Rebates"),
        ("NET_REV", "Net Revenue"),
        ("ACC-5010", "Less: Cost of Goods Sold"),
        ("GP", "Gross Profit"),
        ("ACC-6100", "Less: Selling Expenses"),
        ("ACC-6200", "Less: Marketing Expenses"),
        ("ACC-6300", "Less: Distribution Expenses"),
        ("ACC-6400", "Less: Employee Expenses"),
        ("ACC-6500", "Less: Administrative Expenses"),
        ("ACC-6600", "Less: Technology Expenses"),
        ("ACC-6700", "Less: Other Operating Expenses"),
        ("EBITDA", "EBITDA"),
        ("ACC-7010", "Less: Depreciation & Amortization"),
        ("EBIT", "EBIT"),
        ("ACC-8010", "Add: Other Non-Operating Income"),
        ("ACC-8110", "Less: Finance Costs"),
        ("PBT", "Profit Before Tax"),
        ("ACC-9010", "Less: Income Tax Expense"),
        ("NI", "Net Income"),
    ]
    for idx, (aid, lbl) in enumerate(pnl_lines, start=3):
        ws.cell(row=idx, column=1, value=aid)
        ws.cell(row=idx, column=2, value=lbl)
        if aid.startswith("ACC-"):
            ws.cell(row=idx, column=3, value=f'=SUMIFS(\'Historical Actuals\'!$C:$C,\'Historical Actuals\'!$B:$B,A{idx},\'Historical Actuals\'!$A:$A,">=2026-01",\'Historical Actuals\'!$A:$A,"<=2026-09")').font = f_link
            ws.cell(row=idx, column=4, value=f'=SUMIFS(\'Approved Budget\'!$C:$C,\'Approved Budget\'!$B:$B,A{idx},\'Approved Budget\'!$A:$A,">=2026-01",\'Approved Budget\'!$A:$A,"<=2026-09")').font = f_link
        elif aid == "NET_REV":
            for c, col in [(3, "C"), (4, "D")]:
                ws.cell(row=idx, column=c, value=f"={col}3-SUM({col}4:{col}7)").font = f_formula
        elif aid == "GP":
            for c, col in [(3, "C"), (4, "D")]:
                ws.cell(row=idx, column=c, value=f"={col}8-{col}9").font = f_formula
        elif aid == "EBITDA":
            for c, col in [(3, "C"), (4, "D")]:
                ws.cell(row=idx, column=c, value=f"={col}10-SUM({col}11:{col}17)").font = f_formula
        elif aid == "EBIT":
            for c, col in [(3, "C"), (4, "D")]:
                ws.cell(row=idx, column=c, value=f"={col}18-{col}19").font = f_formula
        elif aid == "PBT":
            for c, col in [(3, "C"), (4, "D")]:
                ws.cell(row=idx, column=c, value=f"={col}20+{col}21-{col}22").font = f_formula
        elif aid == "NI":
            for c, col in [(3, "C"), (4, "D")]:
                ws.cell(row=idx, column=c, value=f"={col}23-{col}24").font = f_formula

        ws.cell(row=idx, column=5, value=f"=C{idx}-D{idx}").font = f_formula
        ws.cell(row=idx, column=6, value=f'=IFERROR(E{idx}/ABS(D{idx}),"N/M")').font = f_formula
        for c in (3, 4, 5):
            ws.cell(row=idx, column=c).number_format = num_fmt
        ws.cell(row=idx, column=6).number_format = pct_fmt
        if not aid.startswith("ACC-"):
            for c in range(1, 7):
                ws.cell(row=idx, column=c).fill = fill_sub
                ws.cell(row=idx, column=c).font = Font(name="Calibri", size=10, bold=True)

    # 7. Budget vs Actual
    ws = wb.create_sheet("Budget vs Actual")
    ws.append(["Line Item", "YTD Actual", "YTD Budget", "Variance", "Variance %"])
    style_header(ws, 1, 5)
    for idx in range(3, 26):
        r = idx - 1
        ws.cell(row=r, column=1, value=f"='Management P&L'!B{idx}").font = f_link
        ws.cell(row=r, column=2, value=f"='Management P&L'!C{idx}").font = f_link
        ws.cell(row=r, column=3, value=f"='Management P&L'!D{idx}").font = f_link
        ws.cell(row=r, column=4, value=f"=B{r}-C{r}").font = f_formula
        ws.cell(row=r, column=5, value=f'=IFERROR(D{r}/ABS(C{r}),"N/M")').font = f_formula
        for c in (2, 3, 4):
            ws.cell(row=r, column=c).number_format = num_fmt
        ws.cell(row=r, column=5).number_format = pct_fmt

    # 8. Department Analysis
    dept_agg = fin[(fin["period"].between("2026-01", "2026-09")) & (fin["account_id"].str.startswith("ACC-6"))].groupby(
        ["department_id", "scenario_id"], as_index=False
    )["amount_inr"].sum().pivot(index="department_id", columns="scenario_id", values="amount_inr").fillna(0).reset_index()
    ws = wb.create_sheet("Department Analysis")
    ws.append(["Department", "YTD Actual OPEX", "YTD Budget OPEX", "Variance", "Utilization %"])
    style_header(ws, 1, 5)
    dname_map = dict(zip(dept["department_id"], dept["department_name"]))
    for idx, r in dept_agg.iterrows():
        row_num = idx + 2
        ws.cell(row=row_num, column=1, value=dname_map.get(r["department_id"], r["department_id"]))
        ws.cell(row=row_num, column=2, value=round(float(r.get("ACT", 0)), 2)).number_format = num_fmt
        ws.cell(row=row_num, column=3, value=round(float(r.get("BUD", 0)), 2)).number_format = num_fmt
        ws.cell(row=row_num, column=4, value=f"=B{row_num}-C{row_num}").number_format = num_fmt
        ws.cell(row=row_num, column=5, value=f"=IFERROR(B{row_num}/C{row_num},0)").number_format = pct_fmt

    # 9. Revenue Analysis (by Market YTD 2026)
    rev_mkt = fin[(fin["period"].between("2026-01", "2026-09")) & (fin["account_id"] == "ACC-4010") & (fin["scenario_id"] == "ACT")].groupby("market_id", as_index=False)["amount_inr"].sum()
    ws = wb.create_sheet("Revenue Analysis")
    ws.append(["Market", "YTD 2026 Gross Sales (INR)", "Share %"])
    style_header(ws, 1, 3)
    mname_map = dict(zip(mkt["market_id"], mkt["market_name"]))
    for idx, r in rev_mkt.iterrows():
        rn = idx + 2
        ws.cell(row=rn, column=1, value=mname_map.get(r["market_id"], r["market_id"]))
        ws.cell(row=rn, column=2, value=round(float(r["amount_inr"]), 2)).number_format = num_fmt
        ws.cell(row=rn, column=3, value=f"=B{rn}/SUM($B$2:$B${len(rev_mkt)+1})").number_format = pct_fmt

    # 10. Rolling Forecast
    ws = wb.create_sheet("Rolling Forecast")
    ws.append(["Metric", "9M Actuals", "3M Forecast (LE)", "FY26 Latest Estimate", "FY26 Budget", "Outlook Variance"])
    style_header(ws, 1, 6)
    ws.append([
        "Gross Sales",
        "='Management P&L'!C3",
        "=SUMIFS('Historical Actuals'!$C:$C,'Historical Actuals'!$B:$B,\"ACC-4010\",'Historical Actuals'!$A:$A,\">=2026-10\",'Historical Actuals'!$A:$A,\"<=2026-12\")",
        "=B2+C2",
        "=SUMIFS('Approved Budget'!$C:$C,'Approved Budget'!$B:$B,\"ACC-4010\")",
        "=D2-E2",
    ])
    for c in range(2, 7):
        ws.cell(row=2, column=c).number_format = num_fmt

    # 11. Scenario Analysis
    ws = wb.create_sheet("Scenario Analysis")
    ws.append(["Metric", "Base Case", "Upside Case", "Downside Case"])
    style_header(ws, 1, 4)
    ws.append(["FY26 Gross Sales LE", "='Rolling Forecast'!D2", "=B2*(1+Assumptions!C4)*(1+Assumptions!C5)", "=B2*(1+Assumptions!D4)*(1+Assumptions!D5)"])
    for c in range(2, 5):
        ws.cell(row=2, column=c).number_format = num_fmt

    # 12. Sensitivity Analysis
    ws = wb.create_sheet("Sensitivity Analysis")
    ws.append(["Q4 Volume Shock \\ Price Shock", -0.04, 0.0, 0.04])
    style_header(ws, 1, 4)
    for i, vol in enumerate([-0.05, 0.0, 0.05], start=2):
        ws.cell(row=i, column=1, value=vol).number_format = pct_fmt
        for j, col in enumerate(["B", "C", "D"], start=2):
            ws.cell(row=i, column=j, value=f"='Rolling Forecast'!$B$2+'Rolling Forecast'!$C$2*(1+$A{i})*(1+{col}$1)").number_format = num_fmt

    # 13. KPI Summary
    ws = wb.create_sheet("KPI Summary")
    ws.append(["KPI", "YTD Actual", "YTD Budget"])
    style_header(ws, 1, 3)
    kpis = [
        ("Net Revenue", "='Management P&L'!C8", "='Management P&L'!D8", num_fmt),
        ("Gross Margin %", "='Management P&L'!C10/'Management P&L'!C8", "='Management P&L'!D10/'Management P&L'!D8", pct_fmt),
        ("EBITDA", "='Management P&L'!C18", "='Management P&L'!D18", num_fmt),
        ("EBITDA Margin %", "='Management P&L'!C18/'Management P&L'!C8", "='Management P&L'!D18/'Management P&L'!D8", pct_fmt),
        ("Net Income", "='Management P&L'!C25", "='Management P&L'!D25", num_fmt),
    ]
    for i, (k, f1, f2, fmt) in enumerate(kpis, start=2):
        ws.cell(row=i, column=1, value=k)
        ws.cell(row=i, column=2, value=f1).number_format = fmt
        ws.cell(row=i, column=3, value=f2).number_format = fmt

    # 14. Validation Checks
    ws = wb.create_sheet("Validation Checks")
    ws.append(["Validation Check", "Result", "Status"])
    style_header(ws, 1, 3)
    ws.append(["Gross Profit = Net Revenue - COGS (Diff)", "='Management P&L'!C10-('Management P&L'!C8-'Management P&L'!C9)", '=IF(ABS(B2)<1,"PASS","FAIL")'])
    ws.append(["Net Income = PBT - Tax (Diff)", "='Management P&L'!C25-('Management P&L'!C23-'Management P&L'!C24)", '=IF(ABS(B3)<1,"PASS","FAIL")'])

    # Auto-fit columns cleanly
    for s in wb.worksheets:
        s.views.sheetView[0].showGridLines = True
        for col in s.columns:
            max_len = max((len(str(cell.value or "")) for cell in col[:25]), default=10)
            s.column_dimensions[col[0].column_letter].width = min(42, max(14, max_len + 4))

    wb.save(out_path)
    print(f"Generated {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
