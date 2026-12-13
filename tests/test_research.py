import numpy as np
import pandas as pd
from research import load_events, run

def test_pipeline(tmp_path):
    # Synthetic fixture: verifies mechanics, not scientific performance.
    rng = np.random.default_rng(42)
    n = 400
    data = {f"PRI_{i}": rng.normal(size=n) for i in range(17)}
    data.update({f"DER_{i}": rng.normal(size=n) for i in range(13)})
    data["PRI_0"][0] = -999
    data.update(EventId=np.arange(n), Label=np.where(data["PRI_1"]>0,"s","b"), Weight=np.ones(n), KaggleWeight=np.ones(n), KaggleSet=["t"]*n)
    path = tmp_path / "fixture.csv"
    pd.DataFrame(data).to_csv(path,index=False)
    X,y = load_events(path)
    assert X.shape == (n,30)
    assert np.isnan(X.iloc[0,0])
    assert "Weight" not in X
    result = run(path,tmp_path/"results",limit=0)
    assert len(result)==9 and result.roc_auc.between(0,1).all()
    assert (tmp_path/"results"/"roc.png").exists()
