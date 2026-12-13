# Beyond the Collision

An educational computational particle-physics project: can physics-derived variables improve machine-learning discrimination of simulated Higgs-to-tau-tau signal and background events?

**Status:** baseline real-data experiment completed; extended study configured. AI-assisted initial implementation. No scientific findings or CERN affiliation are claimed.

## Run

1. Download the CSV (extract if needed) from the official [ATLAS dataset record](https://opendata.cern.ch/record/atlas-328).
2. Create a Python 3.10+ environment and install `pip install -r requirements.txt`.
3. Run `python research.py /path/to/atlas.csv --limit 50000` (use `--limit 0` for the full dataset).
4. Inspect `results/metrics.csv`, `results/run.json` and `results/roc.png`.
5. Run `python -m pytest -q` to check the pipeline on a synthetic fixture. Fixture scores are not scientific results.

## Design

Compare logistic regression, random forest and histogram gradient boosting on identical stratified held-out events, using primary features, derived features and both. Missing-value sentinel -999 is converted to NaN; preprocessing is fitted on training data only. Event identifiers, labels, weights and split metadata never enter model features. ROC-AUC is the main metric; average precision, precision, recall and F1 are secondary. The threshold is fixed at 0.5, with no test-set tuning.

## Scientific context and limitations

The ATLAS sample contains simulated Higgs decays to tau pairs and simulated backgrounds, not a new observation of the Higgs. Derived variables encode physics knowledge; testing their contribution is a feature-ablation exercise. The default 50,000-event stratified sample is a computational convenience. The metrics here are unweighted educational classification metrics, not the official competition AMS or evidence of discovery. An extended exploratory study uses validation-only threshold tuning, physical event weights and repeated holdouts; an untouched official test split and formal uncertainty estimates remain future work. A student should run the experiment, interpret outputs and document their own contributions before describing it as completed research.

## Source

ATLAS collaboration (2014). Dataset from the ATLAS Higgs Boson Machine Learning Challenge 2014. CERN Open Data Portal. https://doi.org/10.7483/OPENDATA.ATLAS.ZBP2.M5T8 (CC0). CERN and ATLAS do not endorse this project.

## Results and extended study

See the [baseline report](reports/baseline.md) for the verified initial run (best ROC-AUC 0.905557). The extended experiment uses three seeded 60/20/20 splits, weighted evaluation, validation-only threshold selection, an exploratory AMS proxy, and permutation importance. Run `python extended.py /path/to/atlas.csv.gz` or use the ATLAS extended experiment workflow. The reported standard deviation across overlapping splits is descriptive, not a confidence interval. The AMS proxy rescales class weights to the full input sample and is not comparable to the official competition leaderboard. Results of the extended study are pending verification.
