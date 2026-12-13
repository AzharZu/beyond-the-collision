# Baseline experiment — 13 December 2026

## Research question
Do physics-derived features improve discrimination between simulated Higgs signal and background events?

## Provenance
[Successful GitHub Actions run 49043874623](https://github.com/AzharZu/beyond-the-collision/actions/runs/49043874623), commit 606c3d4b03e6aed1ff6b4dbb85198eae92d03168. The workflow passed its synthetic smoke test and executed the ATLAS experiment. The following rounded metrics were supplied by the repository owner; representative values were independently checked against the workflow log. The run artifact contains the original CSV, ROC figure, environment and dataset checksum.

## Results
| Features | Model | ROC-AUC | AP | Precision | Recall | F1 |
|---|---|---:|---:|---:|---:|---:|
| Primary | Logistic | .714173 | .522962 | .581381 | .220791 | .320041 |
| Primary | Forest | .815568 | .701195 | .705617 | .511824 | .593296 |
| Primary | Boosting | .827479 | .719228 | .699761 | .549520 | .615607 |
| Derived | Logistic | .789526 | .641867 | .642812 | .473191 | .545111 |
| Derived | Forest | .901201 | .835357 | .802133 | .704285 | .750031 |
| Derived | Boosting | .902010 | .836616 | .785789 | .704285 | .742808 |
| All | Logistic | .819040 | .673279 | .678648 | .521658 | .589886 |
| All | Forest | .902931 | .836200 | .804675 | .701241 | .749406 |
| All | Boosting | .905557 | .844608 | .793050 | .715992 | .752553 |

## Interpretation
Compared with primary features alone, derived features increased AUC by .07535, .08563 and .07453 for logistic regression, random forest and boosting, respectively. For boosting, adding primary features to derived features increased AUC by only .00355. These observations support further investigation of the value of domain-informed feature engineering on this simulated dataset. They do not establish causal effects or statistical significance.

## Limitations
One random holdout, unweighted metrics, no official challenge split, fixed classification threshold, no confidence intervals. This is an educational reproduction/extension, not a new particle-physics discovery. Derived and primary feature groups differ in dimensionality, missingness and information content. No causal conclusion can be drawn. The baseline is exploratory; subsequent experiments are also exploratory unless evaluated on an untouched dataset.

## Contributions
Initial code and documentation were prepared with AI assistance. The repository owner initiated the project, created the repository and retrieved the experiment output. Further independent physics study, interpretation and review by the student are needed before claiming independent research expertise.
