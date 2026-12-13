"""Exploratory repeated holdout with weighted metrics and feature importance."""
import argparse
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score
from sklearn.inspection import permutation_importance

def ams(s,b):
    return np.sqrt(max(0,2*((s+b+10)*np.log1p(s/(b+10))-s)))

def evaluate(y,p,w,threshold):
    selected=p>=threshold
    return ams(w[selected & (y==1)].sum(),w[selected & (y==0)].sum())

def run(path,out,limit=50000,seeds=(42,73,101)):
    df=pd.read_csv(path)
    df.columns=df.columns.str.strip()
    cols=[c for c in df if c.startswith(('PRI_','DER_'))]
    if len(cols)!=30 or not {'Weight','Label','EventId'}.issubset(df):
        raise ValueError('Expected official labeled ATLAS CSV')
    if df.EventId.duplicated().any() or set(df.Label.unique())!={'s','b'}:
        raise ValueError('Invalid event identifiers or labels')
    X=df[cols].replace(-999,np.nan)
    y=df.Label.map({'s':1,'b':0}).to_numpy()
    w=df.Weight.to_numpy(dtype=float)
    if not np.isfinite(w).all() or (w<0).any():
        raise ValueError('Weights must be finite and nonnegative')
    groups={'primary':[c for c in cols if c.startswith('PRI_')],
            'derived':[c for c in cols if c.startswith('DER_')],'all':cols}
    rows=[]; importance=[]
    for seed in seeds:
        idx=np.arange(len(df))
        if limit and len(idx)>limit:
            idx,_=train_test_split(idx,train_size=limit,stratify=y,random_state=seed)
        train,rest=train_test_split(idx,test_size=.4,stratify=y[idx],random_state=seed)
        val,test=train_test_split(rest,test_size=.5,stratify=y[rest],random_state=seed)
        # Scale evaluation weights to the full dataset by class. This is an
        # exploratory AMS proxy, not an official competition score.
        def scaled(i):
            result=w[i].copy()
            for c in (0,1):
                m=y[i]==c
                if result[m].sum()<=0: raise ValueError('Zero class weight')
                result[m]*=w[y==c].sum()/result[m].sum()
            return result
        vw,tw=scaled(val),scaled(test)
        for group,features in groups.items():
            model=HistGradientBoostingClassifier(max_iter=100,random_state=seed)
            model.fit(X.iloc[train][features],y[train])
            vp=model.predict_proba(X.iloc[val][features])[:,1]
            tp=model.predict_proba(X.iloc[test][features])[:,1]
            thresholds=np.linspace(.01,.99,99)
            threshold=max(thresholds,key=lambda t:evaluate(y[val],vp,vw,t))
            rows.append(dict(seed=seed,features=group,unweighted_auc=roc_auc_score(y[test],tp),
                weighted_auc=roc_auc_score(y[test],tp,sample_weight=tw),
                weighted_ap=average_precision_score(y[test],tp,sample_weight=tw),
                validation_threshold=threshold,test_ams_proxy=evaluate(y[test],tp,tw,threshold)))
            if group=='all':
                pi=permutation_importance(model,X.iloc[test][features],y[test],
                    scoring='roc_auc',n_repeats=3,random_state=seed,n_jobs=1)
                importance.extend(dict(seed=seed,feature=f,auc_drop=v) for f,v in zip(features,pi.importances_mean))
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    result=pd.DataFrame(rows)
    result.to_csv(out/'repeated_metrics.csv',index=False)
    result.groupby('features')[['unweighted_auc','weighted_auc','weighted_ap','test_ams_proxy']].agg(['mean','std']).to_csv(out/'summary.csv')
    pd.DataFrame(importance).to_csv(out/'importance.csv',index=False)
    print(result.to_string(index=False))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('csv');p.add_argument('--out',default='results/extended');p.add_argument('--limit',type=int,default=50000)
    a=p.parse_args();run(a.csv,a.out,a.limit)
