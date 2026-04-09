import pandas as pd
import numpy as np
import re

def get_categorical_variability(cv_value):
    if pd.isna(cv_value): return "N/A"
    if cv_value < 0.3: return "Low"
    elif cv_value < 0.6: return "Moderate"
    else: return "High"

def calculate_detailed_variability(df, group_col, metric_col, site_col=None, is_pivoted=False, date_columns=None, figure_col=None, figure_labels=None):
    """
    Returns: { "status": "...", "cv": 0.58, "sku_highlights": "3/5", "top_sites": [], "spikes": [] }
    """
    if df.empty: return {"status": "N/A", "cv": 0, "sku_highlights": "N/A", "top_sites": [], "spikes": []}
    
    # ── 1. Data Preparation ───────────────────────────────────────────────────
    analysis_df = pd.DataFrame()
    
    if is_pivoted and figure_col and date_columns:
        # Filter for relevant rows
        target_labels = figure_labels if figure_labels else ['total forecast/order', 'forecast', 'demand', 'total demand']
        demand_rows = df[df[figure_col].astype(str).str.strip().lower().isin([l.lower() for l in target_labels])]
        if demand_rows.empty: return {"status": "N/A", "cv": 0, "sku_highlights": "", "top_sites": [], "spikes": []}
        
        # Melt to long format
        id_vars = [sku for sku in [group_col, site_col] if sku in df.columns]
        analysis_df = demand_rows.melt(id_vars=id_vars, value_vars=date_columns, var_name='Week', value_name='Value')
        analysis_df['Value'] = pd.to_numeric(analysis_df['Value'], errors='coerce').fillna(0)
        group_key = [group_col]
        if site_col and site_col in analysis_df.columns:
            group_key.append(site_col)
        metric_key = 'Value'
        week_key = 'Week'
    else:
        # Tabular format
        if metric_col not in df.columns: return {"status": "N/A", "cv": 0, "sku_highlights": "", "top_sites": [], "spikes": []}
        analysis_df = df.copy()
        analysis_df[metric_col] = pd.to_numeric(analysis_df[metric_col], errors='coerce').fillna(0)
        group_key = [group_col]
        if site_col and site_col in df.columns:
            group_key.append(site_col)
        metric_key = metric_col
        week_key = next((c for c in ['Week_Index', 'Week'] if c in df.columns), None)

    # ── 2. Core CV Calculation ───────────────────────────────────────────────
    sku_stats = analysis_df.groupby(group_key)[metric_key].agg(['std', 'mean']).reset_index()
    def calc_cv(row):
        if row['mean'] <= 0: return 1.0 if row['std'] > 0 else 0.0
        return row['std'] / row['mean']
    
    sku_stats['cv'] = sku_stats.apply(calc_cv, axis=1)
    avg_cv = sku_stats['cv'].mean()
    high_vol_skus = sku_stats[sku_stats['cv'] >= 0.6]
    sku_highlights = f"{len(high_vol_skus)}/{len(sku_stats)} SKU-Site pairs"
    
    # ── 3. Site Drivers ───────────────────────────────────────────────────────
    top_sites = []
    if site_col and site_col in analysis_df.columns:
        site_stats = analysis_df.groupby(site_col)[metric_key].agg(['std', 'mean']).reset_index()
        site_stats['cv'] = site_stats.apply(calc_cv, axis=1)
        top_sites = site_stats.sort_values('cv', ascending=False).head(2)[site_col].tolist()

    # ── 4. Time Spikes (Enhanced Sensitivity) ──────────────────────────────
    spikes = []
    if week_key:
        weekly_demand_df = analysis_df.groupby(week_key)[metric_key].sum().reset_index()
        if len(weekly_demand_df) > 1:
            vals = weekly_demand_df[metric_key]
            mean_val = vals.mean()
            std_val = vals.std()
            
            if mean_val > 0:
                threshold = mean_val + (3 * std_val if not pd.isna(std_val) else 0)
                spike_raw = weekly_demand_df[weekly_demand_df[metric_key] > threshold][week_key].tolist()
                
                # Intelligent label formatting: Prefix with 'Week' if just a number
                formatted_spikes = []
                for s in spike_raw:
                    s_str = str(s).strip()
                    if s_str.isdigit():
                        formatted_spikes.append(f"Week {s_str}")
                    else:
                        formatted_spikes.append(s_str)
                
                def natural_sort_key_spk(x):
                    parts = re.findall(r'\d+|\D+', str(x))
                    return [int(p) if p.isdigit() else p.lower() for p in parts]
                
                spikes = sorted(formatted_spikes, key=natural_sort_key_spk)

    return {
        "status": get_categorical_variability(avg_cv),
        "cv": round(avg_cv, 2),
        "sku_highlights": sku_highlights,
        "top_sites": top_sites,
        "spikes": spikes
    }

def calculate_data_consistency(df):
    if df.empty: return {"overall": "N/A", "sub_metrics": {}}
    cols = df.columns.tolist()
    date_cols = [c for c in cols if re.match(r'\d{4}-\d{2}-\d{2}', str(c))]
    def find_in_list(possible):
        for c in cols:
            if str(c).strip().lower() in [p.lower() for p in possible]: return c
        return None
    figure_col = find_in_list(['Figure Name', 'Metric', 'Indicator'])
    sku_col = find_in_list(['SKU', 'Material', 'Material / SKU ID'])
    site_col = find_in_list(['Site', 'Site ID', 'Location'])
    rule_stats = {"Inventory Balance": [], "Supply (Plan+Confirm)": [], "Total Demand": []}
    
    if figure_col and date_cols and sku_col:
        group_cols = [sku_col]
        if site_col: group_cols.append(site_col)
        all_checks_passed = None
        for d_col in date_cols:
            sub_df = df[group_cols + [figure_col, d_col]].copy()
            sub_df[d_col] = pd.to_numeric(sub_df[d_col], errors='coerce').fillna(0)
            pivoted = sub_df.pivot_table(index=group_cols, columns=figure_col, values=d_col, aggfunc='sum').reset_index()
            p_cols = pivoted.columns.tolist()
            def get_p_col(possible):
                return next((c for c in p_cols if str(c).strip().lower() in [p.lower() for p in possible]), None)
            s_inv = get_p_col(['Start Inventory', 'Opening Stock'])
            t_sup = get_p_col(['Total Supply', 'Total_Supply', 'Supply'])
            t_dem = get_p_col(['Total Demand', 'Total_Demand', 'Demand'])
            e_inv = get_p_col(['End. Inventory', 'End Inventory', 'Closing Stock'])
            c_prd = get_p_col(['Confirm Prod', 'Confirmed supply quantities', 'Confirmed'])
            p_prd = get_p_col(['Planned Prod', 'Planned supply quantities', 'Planned', 'Dist. Receipt Planned'])
            f_cast = get_p_col(['Total Forecast/Order', 'Forecast quantity', 'Forecast'])
            b_ord = get_p_col(['Start Backorder', 'Back Order quantity', 'Backorder', 'Start_Backorder'])
            day_checks = []
            if all([s_inv, t_sup, t_dem, e_inv]):
                p = (pivoted[s_inv] + pivoted[t_sup] - pivoted[t_dem]).round(2) == pivoted[e_inv].round(2)
                rule_stats["Inventory Balance"].append(p)
                day_checks.append(p)
            if all([c_prd, p_prd, t_sup]):
                p = (pivoted[c_prd] + pivoted[p_prd]).round(2) == pivoted[t_sup].round(2)
                rule_stats["Supply (Plan+Confirm)"].append(p)
                day_checks.append(p)
            elif all([c_prd, t_sup]):
                p = pivoted[c_prd].round(2) == pivoted[t_sup].round(2)
                rule_stats["Supply (Plan+Confirm)"].append(p)
                day_checks.append(p)
            if all([f_cast, b_ord, t_dem]):
                p = (pivoted[f_cast] + pivoted[b_ord]).round(2) == pivoted[t_dem].round(2)
                rule_stats["Total Demand"].append(p)
                day_checks.append(p)
            if day_checks:
                day_pass = day_checks[0]
                for r in day_checks[1:]: day_pass = day_pass & r
                all_checks_passed = day_pass if all_checks_passed is None else (all_checks_passed & day_pass)
        inconsistent_rows = []
        for k, v in rule_stats.items():
            if v:
                total_pos = sum(s.size for s in v)
                total_pass = sum(s.sum() for s in v)
                sub_results[k] = f"{(total_pass / total_pos) * 100:.1f}%"
                
                # Capture failing rows for this rule
                for i, check_series in enumerate(v):
                    fail_mask = ~check_series
                    if fail_mask.any():
                        # We need to get the pivoted data for this date col again or store it
                        # For simplicity, we'll re-run or store in the loop. 
                        # Let's re-calculate indices for the sample.
                        pass # Refined below
            else: sub_results[k] = "N/A"

        # Refined capture of inconsistent rows
        total_affected_count = 0
        if all_checks_passed is not None:
            fail_indices = all_checks_passed[~all_checks_passed].index
            total_affected_count = len(fail_indices)
            
            # Since we pivoted per date_col, all_checks_passed is tricky for "raw" rows.
            # However, for the drill-down, we want the pivoted row view anyway.
            # Let's re-run the pivoting one more time to capture the full row context for inconsistent ones.
            # But that's slow. Better way: capture them inside the date_col loop.
            pass

        # RE-IMPLEMENTED FOR EFFICIENCY:
        inconsistent_records = []
        total_affected = 0
        if figure_col and date_cols and sku_col:
            for d_col in date_cols:
                sub_df = df[group_cols + [figure_col, d_col]].copy()
                sub_df[d_col] = pd.to_numeric(sub_df[d_col], errors='coerce').fillna(0)
                pivoted = sub_df.pivot_table(index=group_cols, columns=figure_col, values=d_col, aggfunc='sum').fillna(0).reset_index()
                p_cols = pivoted.columns.tolist()
                
                s_inv = get_p_col(['Start Inventory', 'Opening Stock'])
                t_sup = get_p_col(['Total Supply', 'Total_Supply', 'Supply'])
                t_dem = get_p_col(['Total Demand', 'Total_Demand', 'Demand'])
                e_inv = get_p_col(['End. Inventory', 'End Inventory', 'Closing Stock'])
                c_prd = get_p_col(['Confirm Prod', 'Confirmed supply quantities', 'Confirmed'])
                p_prd = get_p_col(['Planned Prod', 'Planned supply quantities', 'Planned', 'Dist. Receipt Planned'])
                f_cast = get_p_col(['Total Forecast/Order', 'Forecast quantity', 'Forecast'])
                b_ord = get_p_col(['Start Backorder', 'Back Order quantity', 'Backorder', 'Start_Backorder'])
                
                day_fail_mask = pd.Series(False, index=pivoted.index)
                if all([s_inv, t_sup, t_dem, e_inv]):
                    day_fail_mask |= (pivoted[s_inv] + pivoted[t_sup] - pivoted[t_dem]).round(2) != pivoted[e_inv].round(2)
                if all([c_prd, p_prd, t_sup]):
                    day_fail_mask |= (pivoted[c_prd] + pivoted[p_prd]).round(2) != pivoted[t_sup].round(2)
                if all([f_cast, b_ord, t_dem]):
                    day_fail_mask |= (pivoted[f_cast] + pivoted[b_ord]).round(2) != pivoted[t_dem].round(2)
                
                if day_fail_mask.any():
                    fails = pivoted[day_fail_mask].copy()
                    total_affected += len(fails)
                    if len(inconsistent_records) < 1000:
                        for _, r in fails.head(1000 - len(inconsistent_records)).iterrows():
                            inconsistent_records.append({
                                "SKU": str(r[sku_col]) if sku_col in r else "N/A",
                                "Site": str(r[site_col]) if site_col in r else "N/A",
                                "Week": str(d_col),
                                "Metrics": {
                                    "Start Inventory": float(r.get(s_inv, 0)),
                                    "Total Supply": float(r.get(t_sup, 0)),
                                    "Total Demand": float(r.get(t_dem, 0)),
                                    "End Inventory": float(r.get(e_inv, 0)),
                                    "Expected End Inventory": round(float(r.get(s_inv, 0)) + float(r.get(t_sup, 0)) - float(r.get(t_dem, 0)), 2),
                                    "Discrepancy": round(float(r.get(e_inv, 0)) - (float(r.get(s_inv, 0)) + float(r.get(t_sup, 0)) - float(r.get(t_dem, 0))), 2),
                                    "Planned Supply": float(r.get(p_prd, 0)),
                                    "Confirmed Supply": float(r.get(c_prd, 0)),
                                    "Forecast": float(r.get(f_cast, 0)),
                                    "Backorder": float(r.get(b_ord, 0)),
                                }
                            })
            
            overall = f"{(all_checks_passed.mean() * 100):.1f}%" if all_checks_passed is not None else "N/A"
            return {
                "overall": overall, 
                "sub_metrics": sub_results, 
                "total_affected_rows": total_affected,
                "inconsistent_rows": inconsistent_records
            }
        
        # Fallback for when core columns missing
        return {
            "overall": "N/A", 
            "sub_metrics": {}, 
            "total_affected_rows": 0, 
            "inconsistent_rows": []
        }
    else:
        # Check for "Long Format" where metrics are rows in a single week column
        val_col = find_in_list(['Value', 'Quantity', 'Amount', 'Units'])
        week_col_long = find_in_list(['Week', 'Week_Index', 'Week Index', 'Week Number'])
        
        if figure_col and week_col_long and val_col and sku_col:
            # PIVOT LONG TO WIDE
            group_cols = [sku_col, week_col_long]
            if site_col: group_cols.append(site_col)
            
            pivoted_df = df[group_cols + [figure_col, val_col]].copy()
            pivoted_df[val_col] = pd.to_numeric(pivoted_df[val_col], errors='coerce').fillna(0)
            p_wide = pivoted_df.pivot_table(index=group_cols, columns=figure_col, values=val_col, aggfunc='sum').fillna(0).reset_index()
            
            # Now run checks on p_wide
            p_cols = p_wide.columns.tolist()
            def get_w_col(possible):
                return next((c for c in p_cols if str(c).strip().lower() in [p.lower() for p in possible]), None)
            
            s_inv = get_w_col(['Start Inventory', 'Opening Stock'])
            t_sup = get_w_col(['Total Supply', 'Total_Supply', 'Supply'])
            t_dem = get_w_col(['Total Demand', 'Total_Demand', 'Demand'])
            e_inv = get_w_col(['End. Inventory', 'End Inventory', 'Closing Stock'])
            c_prd = get_w_col(['Confirm Prod', 'Confirmed supply quantities', 'Confirmed'])
            p_prd = get_w_col(['Planned Prod', 'Planned supply quantities', 'Planned', 'Dist. Receipt Planned'])
            f_cast = get_w_col(['Total Forecast/Order', 'Forecast quantity', 'Forecast'])
            b_ord = get_w_col(['Start Backorder', 'Back Order quantity', 'Backorder', 'Start_Backorder'])
            
            checks = []
            sub_results = {}
            if all([s_inv, t_sup, t_dem, e_inv]):
                p = (p_wide[s_inv] + p_wide[t_sup] - p_wide[t_dem]).round(2) == p_wide[e_inv].round(2)
                sub_results["Inventory Balance"] = f"{p.mean()*100:.1f}%"
                checks.append(p)
            if all([c_prd, p_prd, t_sup]):
                p = (p_wide[c_prd] + p_wide[p_prd]).round(2) == p_wide[t_sup].round(2)
                sub_results["Supply (Plan+Confirm)"] = f"{p.mean()*100:.1f}%"
                checks.append(p)
            if all([f_cast, b_ord, t_dem]):
                p = (p_wide[f_cast] + p_wide[b_ord]).round(2) == p_wide[t_dem].round(2)
                sub_results["Total Demand"] = f"{p.mean()*100:.1f}%"
                checks.append(p)
            
            if not checks: return {"overall": "N/A", "sub_metrics": {}}
            
            final_p = checks[0]
            for c in checks[1:]: final_p = final_p & c
            
            fail_mask = ~final_p
            total_affected = int(fail_mask.sum())
            inconsistent_records = []
            if total_affected > 0:
                fails = p_wide[fail_mask].head(1000)
                for _, r in fails.iterrows():
                    inconsistent_records.append({
                        "SKU": str(r.get(sku_col, "N/A")),
                        "Site": str(r.get(site_col, "N/A")),
                        "Week": str(r.get(week_col_long, "N/A")),
                        "Metrics": {
                            "Start Inventory": float(r.get(s_inv, 0)),
                            "Total Supply": float(r.get(t_sup, 0)),
                            "Total Demand": float(r.get(t_dem, 0)),
                            "End Inventory": float(r.get(e_inv, 0)),
                            "Expected End Inventory": round(float(r.get(s_inv, 0)) + float(r.get(t_sup, 0)) - float(r.get(t_dem, 0)), 2),
                            "Discrepancy": round(float(r.get(e_inv, 0)) - (float(r.get(s_inv, 0)) + float(r.get(t_sup, 0)) - float(r.get(t_dem, 0))), 2),
                            "Planned Supply": float(r.get(p_prd, 0)),
                            "Confirmed Supply": float(r.get(c_prd, 0)),
                            "Forecast": float(r.get(f_cast, 0)),
                            "Backorder": float(r.get(b_ord, 0)),
                        }
                    })
            
            return {
                "overall": f"{final_p.mean()*100:.1f}%",
                "sub_metrics": sub_results,
                "total_affected_rows": total_affected,
                "inconsistent_rows": inconsistent_records
            }

        # FINAL FALLBACK (Original behavior for Wide datasets)
        start_inv = find_in_list(['Start Inventory', 'Opening Stock'])
        total_supply = find_in_list(['Total Supply', 'Total_Supply'])
        total_demand = find_in_list(['Total Demand', 'Total_Demand'])
        end_inv = find_in_list(['End. Inventory', 'End Inventory'])
        confirm_prod = find_in_list(['Confirm Prod', 'Confirmed supply quantities', 'Confirmed'])
        planned_prod = find_in_list(['Planned Prod', 'Planned supply quantities', 'Planned', 'Dist. Receipt Planned'])
        forecast = find_in_list(['Total Forecast/Order', 'Forecast quantity'])
        backorder = find_in_list(['Start Backorder', 'Back Order quantity', 'Start_Backorder'])
        
        check_df = df.copy()
        for col in [start_inv, total_supply, total_demand, end_inv, confirm_prod, planned_prod, forecast, backorder]:
            if col: check_df[col] = pd.to_numeric(check_df[col], errors='coerce').fillna(0)
        check_df = check_df.fillna(0)
        
        results = []
        sub_results = {}
        if all([start_inv, total_supply, total_demand, end_inv]):
            p = (check_df[start_inv] + check_df[total_supply] - check_df[total_demand]).round(2) == check_df[end_inv].round(2)
            sub_results["Inventory Balance"] = f"{p.mean()*100:.1f}%"
            results.append(p)
        if all([confirm_prod, planned_prod, total_supply]):
            p = (check_df[confirm_prod] + check_df[planned_prod]).round(2) == check_df[total_supply].round(2)
            sub_results["Supply (Plan+Confirm)"] = f"{p.mean()*100:.1f}%"
            results.append(p)
        elif all([confirm_prod, total_supply]):
            p = check_df[confirm_prod].round(2) == check_df[total_supply].round(2)
            sub_results["Supply (Plan+Confirm)"] = f"{p.mean()*100:.1f}%"
            results.append(p)
        if all([forecast, backorder, total_demand]):
            p = (check_df[forecast] + check_df[backorder]).round(2) == check_df[total_demand].round(2)
            sub_results["Total Demand"] = f"{p.mean()*100:.1f}%"
            results.append(p)
            
        if not results: return {"overall": "N/A", "sub_metrics": {}}
        final_pass = results[0]
        for r in results[1:]: final_pass = final_pass & r
        
        fail_mask = ~final_pass
        total_affected = int(fail_mask.sum())
        inconsistent_records = []
        if total_affected > 0:
            sample = df[fail_mask].head(1000)
            week_col = find_in_list(['Week_Index', 'Week', 'Week Index', 'Week Number'])
            for _, r in sample.iterrows():
                inconsistent_records.append({
                    "SKU": str(r.get(sku_col, "N/A")),
                    "Site": str(r.get(site_col, "N/A")),
                    "Week": str(r.get(week_col, "N/A")),
                    "Metrics": {
                        "Start Inventory": float(r.get(start_inv, 0)),
                        "Total Supply": float(r.get(total_supply, 0)),
                        "Total Demand": float(r.get(total_demand, 0)),
                        "End Inventory": float(r.get(end_inv, 0)),
                        "Expected End Inventory": round(float(r.get(start_inv, 0)) + float(r.get(total_supply, 0)) - float(r.get(total_demand, 0)), 2),
                        "Discrepancy": round(float(r.get(end_inv, 0)) - (float(r.get(start_inv, 0)) + float(r.get(total_supply, 0)) - float(r.get(total_demand, 0))), 2),
                        "Planned Supply": float(r.get(planned_prod, 0)),
                        "Confirmed Supply": float(r.get(confirm_prod, 0)),
                        "Forecast": float(r.get(forecast, 0)),
                        "Backorder": float(r.get(backorder, 0)),
                    }
                })

        return {
            "overall": f"{final_pass.mean()*100:.1f}%", 
            "sub_metrics": sub_results,
            "total_affected_rows": total_affected,
            "inconsistent_rows": inconsistent_records
        }

def calculate_kpis(df):
    if df.empty: return {}
    available_cols = df.columns.tolist()
    def find_col(possible_names):
        for col in available_cols:
            if str(col).strip().lower() in [n.lower() for n in possible_names]: return col
        return None
    date_headers = [c for c in available_cols if re.match(r'\d{4}-\d{2}-\d{2}', str(c))]
    is_pivoted = len(date_headers) > 1
    sku_col = find_col(['SKU', 'Material', 'Material / SKU ID'])
    site_col = find_col(['Site', 'Site ID', 'Location'])
    loc_type_col = find_col(['Location type', 'Site Type', 'Type'])
    week_col = find_col(['Week_Index', 'Week', 'Week Index', 'Week Number'])
    figure_col = find_col(['Figure Name', 'Metric', 'Indicator'])
    
    # ── Core Variables ──────────────────────────────────────────────────────
    duplicates_found = 0
    if is_pivoted and sku_col and site_col and figure_col:
        duplicates_found = df.duplicated(subset=[sku_col, site_col, figure_col]).sum()
    elif not is_pivoted and sku_col and site_col and week_col:
        duplicates_found = df.duplicated(subset=[sku_col, site_col, week_col]).sum()
    
    total_records = f"{len(df)} rows"
    total_cells = df.size

    # ── Data Completeness Calculation ───────────────────────────────────────
    completeness_data = {"value": "N/A", "missing_details": {}, "total_affected_rows": 0, "missing_rows": []}
    if total_cells > 0:
        pct_val = f"{(df.notnull().sum().sum() / total_cells) * 100:.1f}%"
        null_counts = df.isnull().sum()
        details = {str(c): {"count": int(v), "pct": f"{(v/len(df))*100:.1f}%"} for c, v in null_counts.items() if v > 0}
        
        null_mask = df.isnull()
        affected_rows_mask = null_mask.any(axis=1)
        total_affected = int(affected_rows_mask.sum())
        sample_df = df[affected_rows_mask].head(1000)
        missing_rows_sample = []
        for idx, row in sample_df.iterrows():
            row_nulls = null_mask.loc[idx]
            missed_cols = [str(c) for c in df.columns if row_nulls[c]]
            missing_rows_sample.append({
                "SKU": str(row[sku_col]) if sku_col and sku_col in df.columns else "N/A",
                "Site": str(row[site_col]) if site_col and site_col in df.columns else "N/A",
                "Week": str(row[week_col]) if week_col and week_col in df.columns else ("Multiple" if is_pivoted else "N/A"),
                "MissingColumns": missed_cols,
                "RowData": {str(c): str(row[c]) for c in df.columns if not pd.isna(row[c])}
            })
        completeness_data = {"value": pct_val, "missing_details": details, "total_affected_rows": total_affected, "missing_rows": missing_rows_sample}

    consistency_data = calculate_data_consistency(df)
    unique_skus = f"{df[sku_col].nunique()} unique" if sku_col else "N/A"
    sites_str = "N/A"
    if site_col:
        total_sites = df[site_col].nunique()
        if loc_type_col:
            dcs = df[df[loc_type_col].astype(str).str.upper().isin(['DC', 'DC_SITE', 'DC SITE'])][site_col].nunique()
            factory = df[df[loc_type_col].astype(str).str.upper().isin(['FACTORY', 'FAC_SITE', 'FACTORY_SITE', 'FACTORY SITE'])][site_col].nunique()
            sites_str = f"{total_sites} ({dcs} DCs + {factory} Factory)"
        else: sites_str = f"{total_sites} sites"
        
    if is_pivoted:
        def natural_sort_key(x):
            try: return pd.to_datetime(str(x)).timestamp()
            except:
                parts = re.findall(r'\d+|\D+', str(x))
                return [int(p) if p.isdigit() else p.lower() for p in parts]
        sorted_weeks = sorted(date_headers, key=natural_sort_key)
        time_data = {"value": f"{len(date_headers)} Weeks (Pivoted)", "weeks": sorted_weeks}
    elif week_col:
        unique_weeks = df[week_col].dropna().unique().tolist()
        def natural_sort_key_val(x):
            parts = re.findall(r'\d+|\D+', str(x))
            return [int(p) if p.isdigit() else p.lower() for p in parts]
        sorted_w = sorted(unique_weeks, key=natural_sort_key_val)
        time_data = {"value": f"{len(sorted_w)} Weeks", "weeks": [str(w) for w in sorted_w]}
    else: time_data = "N/A"
    
    kpis = {
        "Total Records": total_records,
        "Data Completeness": completeness_data,
        "Data Consistency": consistency_data,
        "SKUs": unique_skus,
        "Sites": sites_str,
        "Planning Horizon": time_data,
        "Duplicates Found": str(duplicates_found)
    }
    
    v_metrics = {"Demand Variability": "N/A", "Forecast Variability": "N/A", "Supply Variability": "N/A"}
    demand_col = find_col(['Total Demand', 'Demand', 'Total Forecast/Order', 'Forecast'])
    forecast_col = find_col(['Total Forecast/Order', 'Forecast'])
    supply_col = find_col(['Total Supply', 'Supply', 'Confirmed supply quantities'])
    if sku_col:
        v_metrics["Demand Variability"] = calculate_detailed_variability(
            df, sku_col, demand_col, site_col=site_col, 
            is_pivoted=is_pivoted, date_columns=date_headers, figure_col=figure_col,
            figure_labels=['Total Demand', 'Demand', 'Total Forecast/Order', 'Forecast']
        )
        v_metrics["Forecast Variability"] = calculate_detailed_variability(
            df, sku_col, forecast_col, site_col=site_col,
            is_pivoted=is_pivoted, date_columns=date_headers, figure_col=figure_col,
            figure_labels=['Total Forecast/Order', 'Forecast']
        ) if forecast_col else "N/A"
        
        v_metrics["Supply Variability"] = calculate_detailed_variability(
            df, sku_col, supply_col, site_col=site_col,
            is_pivoted=is_pivoted, date_columns=date_headers, figure_col=figure_col,
            figure_labels=['Total Supply', 'Supply', 'Confirmed supply quantities']
        ) if supply_col else "N/A"
    return {"kpis": kpis, "variability_metrics": v_metrics}