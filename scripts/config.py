"""Configuration and financial assumptions for Aurevia Consumer Products (ACP)."""

COMPANY_NAME = "Aurevia Consumer Products"
COMPANY_ABBR = "ACP"
CUTOFF_PERIOD = "2026-09"
CUTOFF_DATE = "2026-09-30"
REPORTING_CURRENCY = "INR"

MARKETS = [
    {"market_id": "MKT-IN", "market_name": "India", "region": "South Asia", "country": "India", "local_currency": "INR", "reporting_currency": "INR", "rev_share": 0.58},
    {"market_id": "MKT-SA", "market_name": "Saudi Arabia", "region": "Middle East", "country": "Saudi Arabia", "local_currency": "SAR", "reporting_currency": "INR", "rev_share": 0.15},
    {"market_id": "MKT-AE", "market_name": "UAE", "region": "Middle East", "country": "United Arab Emirates", "local_currency": "AED", "reporting_currency": "INR", "rev_share": 0.12},
    {"market_id": "MKT-UK", "market_name": "United Kingdom", "region": "Europe", "country": "United Kingdom", "local_currency": "GBP", "reporting_currency": "INR", "rev_share": 0.09},
    {"market_id": "MKT-SG", "market_name": "Singapore", "region": "Southeast Asia", "country": "Singapore", "local_currency": "SGD", "reporting_currency": "INR", "rev_share": 0.06},
]

# FX rates: INR per 1 unit of local currency (2023-2025 calibrated to historical averages, 2026-2027 projected)
FX_BASE_RATES = {
    "INR": {2023: 1.00, 2024: 1.00, 2025: 1.00, 2026: 1.00, 2027: 1.00},
    "SAR": {2023: 22.01, 2024: 22.30, 2025: 23.23, 2026: 23.58, 2027: 23.85},
    "AED": {2023: 22.48, 2024: 22.78, 2025: 23.73, 2026: 24.08, 2027: 24.35},
    "GBP": {2023: 102.69, 2024: 106.95, 2025: 114.92, 2026: 118.40, 2027: 119.50},
    "SGD": {2023: 61.48, 2024: 62.63, 2025: 66.70, 2026: 68.50, 2027: 69.20},
    "USD": {2023: 82.57, 2024: 83.67, 2025: 87.15, 2026: 88.40, 2027: 89.20},
}

FX_BUDGET_RATES = {
    "INR": 1.00,
    "SAR": 23.30,
    "AED": 23.80,
    "GBP": 115.50,
    "SGD": 67.00,
    "USD": 87.50,
}

CHANNELS = ["Modern trade", "General trade", "E-commerce", "Wholesale", "Institutional sales"]

CATEGORIES = [
    "Biscuits and snacks",
    "Chocolate and confectionery",
    "Beverages",
    "Dairy and nutrition",
]

# 24 Fictional SKUs across 4 categories (prices & costs in INR base equivalent)
PRODUCTS = [
    # Biscuits and snacks (7 SKUs)
    ("SKU-001", "Aurevia Butter Crunch 200g", "Aurevia Classic", "Biscuits and snacks", "200g", 85.0, 41.0, "2020-01-15", "Active"),
    ("SKU-002", "Aurevia Digestive Oats 250g", "Aurevia Nutri", "Biscuits and snacks", "250g", 110.0, 54.0, "2020-06-01", "Active"),
    ("SKU-003", "CrispBite Masala Crackers 150g", "CrispBite", "Biscuits and snacks", "150g", 65.0, 31.0, "2021-03-10", "Active"),
    ("SKU-004", "Aurevia Cashew Cookies 180g", "Aurevia Classic", "Biscuits and snacks", "180g", 120.0, 58.0, "2021-09-01", "Active"),
    ("SKU-005", "CrispBite Sea Salt Wafers 120g", "CrispBite", "Biscuits and snacks", "120g", 75.0, 38.0, "2022-04-12", "Active"),
    ("SKU-006", "Aurevia Millet Bites 160g", "Aurevia Nutri", "Biscuits and snacks", "160g", 130.0, 68.0, "2024-02-01", "Active"),
    ("SKU-024", "Aurevia Crunch Oat Cookies 200g", "Aurevia Nutri", "Biscuits and snacks", "200g", 140.0, 74.0, "2026-03-01", "New Launch"),

    # Chocolate and confectionery (6 SKUs)
    ("SKU-007", "VelvetCocoa Dark 70% 100g", "VelvetCocoa", "Chocolate and confectionery", "100g", 180.0, 82.0, "2020-02-10", "Active"),
    ("SKU-008", "VelvetCocoa Hazelnut Bar 90g", "VelvetCocoa", "Chocolate and confectionery", "90g", 195.0, 92.0, "2021-01-20", "Active"),
    ("SKU-009", "VelvetCocoa Milk Truffles 150g", "VelvetCocoa", "Chocolate and confectionery", "150g", 260.0, 122.0, "2021-11-01", "Active"),
    ("SKU-010", "CaramelPop Bites 120g", "CaramelPop", "Chocolate and confectionery", "120g", 115.0, 56.0, "2022-07-15", "Active"),
    ("SKU-011", "VelvetCocoa Almond Praline 180g", "VelvetCocoa", "Chocolate and confectionery", "180g", 310.0, 148.0, "2023-05-01", "Active"),
    ("SKU-012", "MintGlow Chews 100g", "CaramelPop", "Chocolate and confectionery", "100g", 70.0, 33.0, "2020-08-18", "Active"),

    # Beverages (6 SKUs)
    ("SKU-013", "ZestSip Mango Nectar 1L", "ZestSip", "Beverages", "1L", 135.0, 69.0, "2020-04-01", "Active"),
    ("SKU-014", "ZestSip Sparkling Lime 330ml", "ZestSip", "Beverages", "330ml", 60.0, 29.0, "2021-05-20", "Active"),
    ("SKU-015", "BrewLeaf Iced Peach Tea 500ml", "BrewLeaf", "Beverages", "500ml", 90.0, 42.0, "2022-03-01", "Active"),
    ("SKU-016", "BrewLeaf Cold Brew Coffee 250ml", "BrewLeaf", "Beverages", "250ml", 145.0, 66.0, "2023-08-10", "Active"),
    ("SKU-017", "ZestSip Mixed Berry 1L", "ZestSip", "Beverages", "1L", 150.0, 79.0, "2024-01-15", "Active"),
    ("SKU-018", "BrewLeaf Green Tea Classic 500ml", "BrewLeaf", "Beverages", "500ml", 85.0, 39.0, "2022-09-12", "Active"),

    # Dairy and nutrition (5 SKUs)
    ("SKU-019", "VitaMalt Health Drink 500g", "VitaMalt", "Dairy and nutrition", "500g", 295.0, 142.0, "2020-01-05", "Active"),
    ("SKU-020", "VitaMalt Protein Shake 250ml", "VitaMalt", "Dairy and nutrition", "250ml", 165.0, 82.0, "2023-02-01", "Active"),
    ("SKU-021", "PureDairy UHT Milk 1L", "PureDairy", "Dairy and nutrition", "1L", 95.0, 56.0, "2020-03-15", "Active"),
    ("SKU-022", "PureDairy Greek Yogurt 400g", "PureDairy", "Dairy and nutrition", "400g", 160.0, 84.0, "2022-11-01", "Active"),
    ("SKU-023", "VitaMalt Kids Nutrition 400g", "VitaMalt", "Dairy and nutrition", "400g", 270.0, 130.0, "2023-09-01", "Active"),
]

DEPARTMENTS = [
    ("DEPT-SLS", "Sales", "Commercial", "Rohan Deshmukh"),
    ("DEPT-MKT", "Marketing", "Commercial", "Meera Nair"),
    ("DEPT-FIN", "Finance", "Corporate", "Vikram Malhotra"),
    ("DEPT-HR", "Human Resources", "Corporate", "Priya Subramanian"),
    ("DEPT-IT", "Information Technology", "Corporate", "Arjun Kapoor"),
    ("DEPT-SUP", "Supply Chain", "Operations", "Sandeep Kulkarni"),
    ("DEPT-MFG", "Manufacturing", "Operations", "Karthik Iyer"),
    ("DEPT-PRC", "Procurement", "Operations", "Neha Verma"),
    ("DEPT-RND", "Research and Development", "Innovation", "Dr. Kavita Rao"),
    ("DEPT-ADM", "Administration", "Corporate", "Sanjay Menon"),
    ("DEPT-LGL", "Legal and Compliance", "Corporate", "Aditi Sen"),
    ("DEPT-CS", "Customer Service", "Commercial", "Rahul Joshi"),
]

ACCOUNTS = [
    # Revenue & Deductions
    ("ACC-4010", "4010", "Gross Sales", "Revenue", "Gross Revenue", "Gross Sales", "Credit", 1, "Higher", "Variable", True),
    ("ACC-4110", "4110", "Sales Returns", "Contra-Revenue", "Sales Deductions", "Less: Sales Returns", "Debit", -1, "Lower", "Variable", True),
    ("ACC-4120", "4120", "Trade Discounts", "Contra-Revenue", "Sales Deductions", "Less: Trade Discounts", "Debit", -1, "Lower", "Variable", True),
    ("ACC-4130", "4130", "Promotional Discounts", "Contra-Revenue", "Sales Deductions", "Less: Promotional Discounts", "Debit", -1, "Lower", "Variable", True),
    ("ACC-4140", "4140", "Customer Rebates", "Contra-Revenue", "Sales Deductions", "Less: Customer Rebates", "Debit", -1, "Lower", "Variable", True),
    # COGS
    ("ACC-5010", "5010", "Cost of Goods Sold", "COGS", "Direct Costs", "Less: Cost of Goods Sold", "Debit", -1, "Lower", "Variable", True),
    # Operating Expenses (excl. D&A)
    ("ACC-6100", "6100", "Selling Expenses", "OPEX", "Commercial OPEX", "Less: Selling Expenses", "Debit", -1, "Lower", "Variable", True),
    ("ACC-6200", "6200", "Marketing Expenses", "OPEX", "Commercial OPEX", "Less: Marketing Expenses", "Debit", -1, "Lower", "Variable", True),
    ("ACC-6300", "6300", "Distribution Expenses", "OPEX", "Supply Chain OPEX", "Less: Distribution Expenses", "Debit", -1, "Lower", "Variable", True),
    ("ACC-6400", "6400", "Employee Expenses", "OPEX", "People Costs", "Less: Employee Expenses", "Debit", -1, "Lower", "Fixed", True),
    ("ACC-6500", "6500", "Administrative Expenses", "OPEX", "G&A", "Less: Administrative Expenses", "Debit", -1, "Lower", "Fixed", True),
    ("ACC-6600", "6600", "Technology Expenses", "OPEX", "G&A", "Less: Technology Expenses", "Debit", -1, "Lower", "Fixed", True),
    ("ACC-6700", "6700", "Other Operating Expenses", "OPEX", "G&A", "Less: Other Operating Expenses", "Debit", -1, "Lower", "Fixed", False),
    # D&A, Non-Op, Tax
    ("ACC-7010", "7010", "Depreciation and Amortization", "D&A", "D&A", "Less: Depreciation and Amortization", "Debit", -1, "Lower", "Fixed", False),
    ("ACC-8010", "8010", "Other Non-Operating Income", "Non-Op Income", "Non-Operating", "Add: Other Non-Operating Income", "Credit", 1, "Higher", "Fixed", False),
    ("ACC-8110", "8110", "Finance Costs", "Non-Op Expense", "Non-Operating", "Less: Finance Costs", "Debit", -1, "Lower", "Fixed", False),
    ("ACC-9010", "9010", "Income Tax Expense", "Tax", "Income Tax", "Less: Income Tax Expense", "Debit", -1, "Lower", "Variable", False),
]

SCENARIOS = [
    ("ACT", "Actual", "Actual", "v1.0", "2026-09-30", "2026-09-30", "Closed"),
    ("BUD", "Original Budget", "Budget", "FY2026-Approved", "2025-12-15", "2026-12-31", "Approved"),
    ("FCST", "Latest Forecast", "Forecast", "LE-2026-09", "2026-09-30", "2026-12-31", "Active"),
    ("FCST_Q1", "Historical Forecast Q1", "Forecast", "LE-2026-03", "2026-03-31", "2026-12-31", "Snapshot"),
    ("FCST_Q2", "Historical Forecast Q2", "Forecast", "LE-2026-06", "2026-06-30", "2026-12-31", "Snapshot"),
    ("BASE", "Base Case", "Scenario", "Base-2026", "2026-09-30", "2026-12-31", "Active"),
    ("UPSIDE", "Upside Case", "Scenario", "Upside-2026", "2026-09-30", "2026-12-31", "Active"),
    ("DOWNSIDE", "Downside Case", "Scenario", "Downside-2026", "2026-09-30", "2026-12-31", "Active"),
    ("AOP", "Annual Operating Plan", "Plan", "AOP-2027", "2026-09-30", "2027-12-31", "Draft"),
]
