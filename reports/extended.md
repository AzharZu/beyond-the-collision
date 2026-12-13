# Beyond the Collision: extended experimental report

## Abstract
This educational study examines the contribution of physics-derived variables to classification of simulated Higgs-to-tau-tau signal and background events using the ATLAS Higgs Machine Learning Challenge dataset. Across three seeded holdouts of 50,000 events each, histogram gradient boosting achieved mean unweighted ROC-AUC 0.904063 with all features and 0.900529 with derived features alone, versus 0.824306 with primary features alone. Permutation analysis identified reconstructed di-tau mass as the feature on which the full model most strongly depended.

## Methods
Three random seeds (42, 73, 101), stratified 60/20/20 training/validation/test splits, histogram gradient boosting, and validation-only threshold selection. Missing sentinel -999 is converted to NaN. Event identifiers and weights are excluded from model predictors. Weighted evaluation uses class-rescaled event weights; AMS is an exploratory proxy, not an official competition score. Permutation importance uses unweighted test AUC with three repetitions per split.

## Results
| Features | AUC mean ± SD | Weighted AUC mean ± SD | Weighted AP mean ± SD | AMS proxy mean ± SD |
|---|---|---|---|---|
| Primary | .824306 ± .003740 | .873786 ± .005575 | .022938 ± .001267 | 1.771 ± .659 |
| Derived | .900529 ± .000624 | .922567 ± .001023 | .060216 ± .009016 | 3.031 ± .166 |
| All | .904063 ± .000733 | .925332 ± .001236 | .064417 ± .009261 | 3.156 ± .340 |

Top permutation importance results, mean AUC drop ± sample SD across splits:

| Feature | Mean | SD |
|---|---:|---:|
| DER_mass_MMC | .135600 | .010065 |
| DER_mass_vis | .039974 | .001773 |
| DER_mass_transverse_met_lep | .033149 | .001442 |
| PRI_tau_pt | .016515 | .000773 |
| DER_deltar_tau_lep | .010887 | .000496 |
| DER_met_phi_centrality | .006754 | .001884 |

## Discussion
Derived variables incorporate physical structure into inputs. The missing mass calculator estimates the mass of the tau-pair system despite unobserved neutrinos. Visible mass and transverse mass describe complementary event kinematics. Their high permutation importance is consistent with the classification task, but does not establish causation or independent information content. Correlated variables and unrealistic combinations introduced by permutation complicate interpretation. Missingness can also carry predictive information. Derived-only AUC is close to the full model on these splits.

## Limitations
Simulated events, overlapping random splits, a limited sample, no untouched official test partition, no systematic detector uncertainties, and no formal confidence intervals. The experiment is an educational study, not a particle discovery or an official ATLAS result. The standard deviations describe observed variation, not statistical significance. The weighted AP values reflect the weighted class distribution and should not be compared directly with unweighted AP.

## Reproducibility
[Successful extended workflow](https://github.com/AzharZu/beyond-the-collision/actions/runs/49044343466). Artifact: extended-atlas-results, ID 16646169885. Dataset SHA256: f370a6c17b2c8f552fb4620385cf8667f9943a5b1afb3f7c6ead84510d04a8dc. Summary and importance values were independently extracted from that artifact.

## References and contributions
ATLAS collaboration, Higgs Boson Machine Learning Challenge dataset, CERN Open Data Portal, https://opendata.cern.ch/record/atlas-328. This report and implementation were prepared with AI assistance. The student must independently review the physics and results before representing them as personal research expertise. No CERN affiliation or endorsement is implied.
