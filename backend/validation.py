import pandas as pd

def validate_data(df):
    """
    Validates supply chain inventory data.
    Returns a list of validation message strings.
    """
    results = []
    
    expected_columns = [
        "Start Inventory", "Total Forecast/Order", "Start Backorder", 
        "Total Demand", "Planned Prod", "Confirm Prod", "Total Supply", 
        "End. Backorder", "End. Inventory", "MSTN Thresold", 
        "ESTN Thresold", "MSTN%", "ESTN%", "Shortage", "Excess"
    ]
    
    # 1. Check for missing columns
    missing_cols = [col for col in expected_columns if col not in df.columns]
    if missing_cols:
        results.append(f"❌ Missing expected columns: {', '.join(missing_cols)}")
    else:
        results.append("✅ All expected columns are present.")
        
    # Proceed to data checks only for available key columns
    available_cols = [col for col in expected_columns if col in df.columns]
    
    # 2. Check for missing (NaN/Null) values
    null_counts = df[available_cols].isnull().sum()
    cols_with_nulls = null_counts[null_counts > 0]
    
    if not cols_with_nulls.empty:
        for col, count in cols_with_nulls.items():
            results.append(f"⚠️ Column '{col}' contains {count} missing values.")
    else:
        results.append("✅ No missing values found in key columns.")
        
    # 3. Check for unexpected negative values
    non_negative_cols = [
        "Start Inventory", "Total Forecast/Order", "Total Demand", 
        "Total Supply", "End. Inventory", "MSTN Thresold", 
        "ESTN Thresold", "Shortage", "Excess"
    ]
    
    negative_issues = False
    for col in non_negative_cols:
        if col in available_cols:
            if pd.api.types.is_numeric_dtype(df[col]):
                negative_count = (df[col] < 0).sum()
                if negative_count > 0:
                    results.append(f"⚠️ Column '{col}' contains {negative_count} negative values, which is unexpected.")
                    negative_issues = True
                    
    if not negative_issues:
        results.append("✅ All applicable inventory and demand metrics are non-negative.")
        
    # 4. Check mathematical logic (e.g. Total Supply = Planned + Confirmed)
    if all(c in available_cols for c in ["Planned Prod", "Confirm Prod", "Total Supply"]):
        if pd.api.types.is_numeric_dtype(df["Total Supply"]) and pd.api.types.is_numeric_dtype(df["Planned Prod"]):
            mismatch_supply = (df["Total Supply"] != (df["Planned Prod"].fillna(0) + df["Confirm Prod"].fillna(0))).sum()
            if mismatch_supply > 0:
                results.append(f"⚠️ Found {mismatch_supply} rows where Total Supply does not equal Planned Prod + Confirm Prod.")
                
    if not any("❌" in r or "⚠️" in r for r in results):
        results.append("🎉 Data validation passed with no major issues!")
        
    return results
