import pandas as pd
import re

def check_consistency():
    file_path = r'C:\Users\703279956\OneDrive - Genpact\Desktop\SnehaSandapu\Genpact\Inventory_Stock\frontend\frontend\generated_data\pivot_visualization.csv'
    df = pd.read_csv(file_path)
    
    available_cols = df.columns.tolist()
    date_cols = [c for c in available_cols if re.match(r'\d{4}-\d{2}-\d{2}', str(c))]
    
    sku_col = 'SKU'
    site_col = 'Site'
    fig_col = 'Figure Name'
    
    # Rules logic
    # 1. End = Start + Supply - Demand
    # 2. Total Supply = Confirm Prod (Found as 'Dist. Receipt Planned' in this file)
    # 3. Total Demand = Total Forecast/Order + Start Backorder
    
    consistency_results = []
    
    for d in date_cols:
        sub = df[[sku_col, site_col, fig_col, d]].copy()
        sub[d] = pd.to_numeric(sub[d], errors='coerce').fillna(0)
        
        piv = sub.pivot_table(index=[sku_col, site_col], columns=fig_col, values=d, aggfunc='sum').reset_index()
        
        # Mapping
        s_inv = 'Start Inventory'
        t_sup = 'Total Supply'
        t_dem = 'Total Demand'
        e_inv = 'End. Inventory'
        c_prd = 'Dist. Receipt Planned' # For this specific file
        f_cast = 'Total Forecast/Order'
        b_ord = 'Start Backorder'
        
        checks = []
        
        # Rule 1
        if all(c in piv.columns for c in [s_inv, t_sup, t_dem, e_inv]):
            passing = (piv[s_inv] + piv[t_sup] - piv[t_dem]).round(2) == piv[e_inv].round(2)
            checks.append(passing)
            
        # Rule 2
        if all(c in piv.columns for c in [c_prd, t_sup]):
            passing = piv[c_prd].round(2) == piv[t_sup].round(2)
            checks.append(passing)
            
        # Rule 3
        if all(c in piv.columns for c in [f_cast, b_ord, t_dem]):
            passing = (piv[f_cast] + piv[b_ord]).round(2) == piv[t_dem].round(2)
            checks.append(passing)
            
        if checks:
            final_pass = checks[0]
            for r in checks[1:]:
                final_pass = final_pass & r
            consistency_results.append(final_pass)
            
    if not consistency_results:
        print("No valid rules could be checked.")
        return
        
    combined = consistency_results[0]
    for r in consistency_results[1:]:
        combined = combined & r
        
    pct = (combined.sum() / len(combined)) * 100
    print(f"Dataset Consistency Score: {pct:.1f}%")
    print(f"Total SKU-Site combinations: {len(combined)}")

if __name__ == "__main__":
    check_consistency()
