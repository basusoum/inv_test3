import pandas as pd

def calculate_kpis(df):
    """
    Calculates essential population metrics for the inventory dashboard.
    Returns exactly 4 summary metrics as requested.
    """
    if df.empty:
        return {}
    
    # 🟢 Column Mapping (Matching synthetic_data.csv)
    sku_col = 'Material / SKU ID'
    site_id_col = 'Site ID'
    loc_type_col = 'Location type'
    week_col = 'Week_Index'
    
    available_cols = df.columns.tolist()
    
    # 1. Total Records
    total_records = f"{len(df)} rows"
    
    # 2. SKUs
    unique_skus = "N/A"
    if sku_col in available_cols:
        unique_skus = f"{df[sku_col].nunique()} unique"
    
    # 3. Sites (Breakdown)
    sites_str = "N/A"
    if all(c in available_cols for c in [site_id_col, loc_type_col]):
        total_sites = df[site_id_col].nunique()
        dcs = df[df[loc_type_col] == 'DC'][site_id_col].nunique()
        factory = df[df[loc_type_col] == 'Factory'][site_id_col].nunique()
        sites_str = f"{total_sites} ({dcs} DCs + {factory} Factory)"
    
    # 4. Planning Horizon
    time_str = "N/A"
    if week_col in available_cols:
        total_weeks = df[week_col].nunique()
        time_str = f"{total_weeks} Weeks"
    elif 'Week' in available_cols:
        total_weeks = df['Week'].nunique()
        time_str = f"{total_weeks} Weeks"

    return {
        "Total Records": total_records,
        "SKUs": unique_skus,
        "Sites": sites_str,
        "Planning Horizon": time_str
    }