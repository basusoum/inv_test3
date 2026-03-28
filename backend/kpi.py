def calculate_kpis(df):
    total_rows = len(df)

    # 🟢 Data Quality
    missing = df.isnull().sum().sum()
    completeness = 100 - (missing / (total_rows * len(df.columns))) * 100

    # 🔵 Logical accuracy
    calc = df["Start Inventory"] + df["Total Supply"] - df["Total Demand"]
    correct = (calc == df["End. Inventory"]).sum()
    accuracy = (correct / total_rows) * 100

    # 🟠 Risk KPIs
    mstn_violation = (df["MSTN%"] > df["MSTN Thresold"]).sum()
    estn_violation = (df["ESTN%"] > df["ESTN Thresold"]).sum()

    # 🔴 Business KPIs
    total_shortage = df["Shortage"].sum()
    total_excess = df["Excess"].sum()

    # 🟣 Data Readiness Score
    readiness = (0.4 * completeness) + (0.6 * accuracy)

    return {
        "Completeness %": round(completeness, 2),
        "Accuracy %": round(accuracy, 2),
        "MSTN Violations": int(mstn_violation),
        "ESTN Violations": int(estn_violation),
        "Total Shortage": float(total_shortage),
        "Total Excess": float(total_excess),
        "Data Readiness Score": round(readiness, 2)
    }