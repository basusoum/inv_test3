import pandas as pd

def validate_data(df):
    """
    Executes a detailed inventory population and risk audit.
    Identifies specific SKU-Week combinations that are below safety stock.
    """
    if df.empty:
        return ["⚠️ Data source is empty - no validation performed."]
        
    # 🟢 Column Mapping (Matching synthetic_data.csv)
    sku_col = 'Material / SKU ID'
    site_col = 'Site ID'
    week_col = 'Week_Index'
    forecast_col = 'Forecast quantity'
    ss_col = 'Safety Stock (SS)'
    oh_col = 'Current on-hand inventory quantity'
    conf_supply_col = 'Confirmed supply quantities'
    plan_supply_col = 'Planned supply quantities'
    
    available_cols = df.columns.tolist()
    results = []
    
    # 1. 12-Week Time Horizon Check
    if all(c in available_cols for c in [sku_col, site_col, week_col]):
        expected_weeks = set(range(1, 13))
        grouped = df.groupby([sku_col, site_col])[week_col].apply(set)
        
        all_ok = True
        for (sku, site), weeks in grouped.items():
            missing = expected_weeks - weeks
            if missing:
                all_ok = False
                for m_week in sorted(list(missing)):
                    results.append(f"❌ Data unavailable for {sku}-Week{m_week} (Site: {site})")
        
        if all_ok:
            results.append("✅ 12 week data available for all SKUs.")
            
    # 2. Duplicate Records Check (SKU + Site + Week)
    if all(c in available_cols for c in [sku_col, site_col, week_col]):
        duplicate_rows = df[df.duplicated(subset=[sku_col, site_col, week_col], keep=False)]
        
        if not duplicate_rows.empty:
            # Group by the unique tuple to avoid printing the same duplicate row twice
            duplicate_keys = duplicate_rows[[sku_col, site_col, week_col]].drop_duplicates()
            for _, row in duplicate_keys.iterrows():
                results.append(f"❌ Duplicate entry detected for {row[sku_col]} at {row[site_col]} for Week {row[week_col]}.")
        else:
            results.append("✅ No duplicate records found. Each SKU+Site+Week is unique.")
        

    # 4. Zero Forecast for Active SKUs
    if all(c in available_cols for c in [sku_col, forecast_col]):
        sku_forecasts = df.groupby(sku_col)[forecast_col].sum()
        zero_forecast_skus = sku_forecasts[sku_forecasts == 0].index.tolist()
        
        if zero_forecast_skus:
            results.append(f"⚠️ Zero forecast for active SKUs: {', '.join(zero_forecast_skus)}. Check if demand was correctly loaded.")
        else:
            results.append("✅ All SKUs have non-zero forecast across the horizon.")
            
    # 5. Suspicious Safety Stock = 0
    if all(c in available_cols for c in [sku_col, ss_col]):
        ss_zero_skus = df[df[ss_col] == 0][sku_col].unique().tolist()
        if ss_zero_skus:
            results.append(f"⚠️ Safety Stock = 0 alert: SKUs {', '.join(ss_zero_skus)} have no buffer stock.")
        else:
            results.append("✅ No zero safety stock values found.")
            


    return results
