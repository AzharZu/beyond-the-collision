"""Educational ATLAS simulated-event classification."""
import argparse
import json
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score, roc_curve, precision_score, recall_score, f1_score

def load_events(path):
    df = pd.read_csv(path)
    df.columns = df.columns.str.strip()
    features = [c for c in df if c.startswith(("PRI_", "DER_"))]
    if len(features) != 30 or not {"Label", "EventId"}.issubset(df.columns):
        raise ValueError("Expected ATLAS CSV with 30 features, EventId and Label")
    if df.EventId.duplicated().any() or set(df.Label.unique()) != {"s", "b"}:
        raise ValueError("Unexpected event IDs or labels")
    return df[features].replace(-999, np.nan), df.Label.map({"b": 0, "s": 1})

def run(path, out, limit=50000, seed=42):
    X, y = load_events(path)
    if limit and len(X) > limit:
        X, _, y, _ = train_test_split(X, y, train_size=limit, stratify=y, random_state=seed)
    tr, te = train_test_split(np.arange(len(X)), test_size=.25, stratify=y, random_state=seed)
    groups = {"primary": [c for c in X if c.startswith("PRI_")],
              "derived": [c for c in X if c.startswith("DER_")], "all": list(X)}
    rows = []
    fig, ax = plt.subplots(figsize=(8, 6))
    for group, cols in groups.items():
        models = {
            "logistic": make_pipeline(SimpleImputer(strategy="median", add_indicator=True), StandardScaler(), LogisticRegression(max_iter=1000, random_state=seed)),
            "forest": make_pipeline(SimpleImputer(strategy="median", add_indicator=True), RandomForestClassifier(n_estimators=100, min_samples_leaf=5, n_jobs=2, random_state=seed)),
            "boosting": HistGradientBoostingClassifier(max_iter=100, random_state=seed)}
        for name, model in models.items():
            model.fit(X.iloc[tr][cols], y.iloc[tr])
            p = model.predict_proba(X.iloc[te][cols])[:, 1]
            pred, truth = p >= .5, y.iloc[te]
            auc = roc_auc_score(truth, p)
            rows.append(dict(features=group, model=name, roc_auc=auc,
                average_precision=average_precision_score(truth, p),
                precision=precision_score(truth, pred, zero_division=0),
                recall=recall_score(truth, pred, zero_division=0),
                f1=f1_score(truth, pred, zero_division=0)))
            fpr, tpr, _ = roc_curve(truth, p)
            ax.plot(fpr, tpr, label=f"{group}/{name}: {auc:.3f}")
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    result = pd.DataFrame(rows)
    result.to_csv(out / "metrics.csv", index=False)
    (out / "run.json").write_text(json.dumps(dict(events=len(X), train=len(tr), test=len(te), seed=seed, signal_fraction=float(y.mean()), source=str(path)), indent=2))
    ax.plot([0, 1], [0, 1], "--")
    ax.set(xlabel="False positive rate", ylabel="True positive rate", title="ATLAS event classification: held-out ROC")
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(out / "roc.png", dpi=160)
    plt.close(fig)
    return result

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("csv")
    p.add_argument("--out", default="results")
    p.add_argument("--limit", type=int, default=50000, help="0 uses all rows")
    p.add_argument("--seed", type=int, default=42)
    a = p.parse_args()
    print(run(a.csv, a.out, a.limit, a.seed).to_string(index=False))
