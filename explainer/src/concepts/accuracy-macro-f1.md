---
title: Accuracy vs Macro-F1 & the Confusion Matrix
topic: metrics
step_link: step-1.html
step_label: Step 1
one_line: Deriving accuracy, precision, recall, F1, and macro-F1 from the confusion matrix, and why accuracy is our primary metric on balanced classes.
prereqs: probability-random-variables
---

## 1. Why it matters here

In [Step 1](../step-1.html), the student chose **classification accuracy** as our primary ranking metric ([Chollet & Watson, 2025, §6.4](../references.html#ref-chollet2025)), keeping **macro-F1**, per-class recall, and the $9 \times 9$ confusion matrix as Tier 3 diagnostics. Two properties of our data drove that decision: our nine classes are nearly balanced (ratio $1.14$), and on the $\approx 10\%$ label-independent noisy slice, expected accuracy stays within $10.22\%\text{–}11.64\%$ regardless of the model's prediction mix (so overall accuracy shifts by at most $\approx 0.14\text{ pp}$), whereas macro-F1 depends on that prediction mix far more.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

A **confusion matrix** $C$ is a $K \times K$ table where row $i$ is the true class and column $j$ is the predicted class. Every correct prediction sits on the main diagonal $C_{ii}$; every mistake sits off-diagonal $C_{ij}$ ($i \ne j$), immediately revealing *which* classes get confused (for example classes `k` and `f`, whose streaks run diagonally with medians only $0.7^\circ$ apart!).

<figure>
<svg viewBox="0 0 600 150" role="img" aria-label="3 by 3 confusion matrix schematic highlighting diagonal true positives in blue, row sum as Recall denominator, and column sum as Precision denominator">
  <rect x="20" y="28" width="174" height="108" rx="6" fill="#f8fafc" stroke="#4a5568"/>
  <!-- Diagonal highlight -->
  <rect x="24" y="32" width="54" height="32" fill="#eef5fc" stroke="#005ab5"/>
  <rect x="80" y="66" width="54" height="32" fill="#eef5fc" stroke="#005ab5"/>
  <rect x="136" y="100" width="54" height="32" fill="#eef5fc" stroke="#005ab5"/>
  <text x="51" y="53" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">TP_a</text>
  <text x="107" y="87" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">TP_b</text>
  <text x="163" y="121" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">TP_c</text>
  <text x="20" y="18" font-weight="700" font-size="11.5" fill="#4a5263">Columns: predicted class</text>

  <rect x="220" y="22" width="366" height="114" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
  <text x="236" y="46" font-weight="700" font-size="12.5" fill="#005ab5">• Accuracy = diagonal sum / total images</text>
  <text x="236" y="70" font-size="12" fill="#1b202b">• Recall_c = TP_c / row c sum (real c found)</text>
  <text x="236" y="94" font-size="12" fill="#1b202b">• Precision_c = TP_c / column c sum (c calls right)</text>
  <text x="236" y="118" font-weight="700" font-size="12" fill="#a85400">• Macro-F1 = unweighted mean of F1_1, …, F1_K</text>
</svg>
<figcaption>All classification metrics read straight off the confusion matrix $C$.</figcaption>
</figure>

## 4. Schematic

Notice the exact structural difference: **Accuracy** weights every *image* equally, whereas **Macro-F1** weights every *class* equally regardless of class count.

<figure>
<svg viewBox="0 0 580 94" role="img" aria-label="Schematic: Confusion matrix branches into Accuracy (per-image global ratio) and Macro-F1 (harmonic mean of precision and recall per class, then averaged)">
  <rect x="10" y="18" width="144" height="58" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="82" y="51" text-anchor="middle" font-weight="700" font-size="12">Matrix C (K × K)</text>

  <line x1="154" y1="36" x2="210" y2="26" stroke="#005ab5" stroke-width="1.8"/>
  <line x1="154" y1="58" x2="210" y2="68" stroke="#a85400" stroke-width="1.8"/>

  <rect x="214" y="6" width="356" height="36" rx="6" fill="#eef5fc" stroke="#005ab5"/>
  <text x="392" y="29" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Accuracy = (Σ Cᵢᵢ) / N   (every image = 1 vote)</text>

  <rect x="214" y="52" width="356" height="36" rx="6" fill="#fff6eb" stroke="#a85400"/>
  <text x="392" y="75" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Macro-F1 = (1/K) Σ F1_c   (every class = 1 vote)</text>
</svg>
</figure>

## 5. Formal definition

Let $C \in \mathbb{Z}_{\ge 0}^{K \times K}$ be the confusion matrix over $N = \sum_{i,j} C_{ij}$ examples ($K = 9$ classes in Project 1). For each class $c \in \{1, \dots, K\}$, define $\text{TP}_c = C_{cc}$, $\text{FN}_c = \sum_{j \ne c} C_{cj}$, and $\text{FP}_c = \sum_{i \ne c} C_{ic}$.

- **Accuracy:**
  $$\operatorname{Acc} = \frac{1}{N}\sum_{c=1}^{K} \text{TP}_c.$$
- **Per-class Precision, Recall, and $F_1$ (harmonic mean):**
  $$\begin{aligned} \operatorname{Prec}_c &= \frac{\text{TP}_c}{\text{TP}_c + \text{FP}_c}, \qquad \operatorname{Rec}_c = \frac{\text{TP}_c}{\text{TP}_c + \text{FN}_c}, \\ F_{1,c} &= \frac{2\,\operatorname{Prec}_c \operatorname{Rec}_c}{\operatorname{Prec}_c + \operatorname{Rec}_c} = \frac{2\,\text{TP}_c}{2\,\text{TP}_c + \text{FP}_c + \text{FN}_c}. \end{aligned}$$
- **Macro-F1:**
  $$\operatorname{Macro\text{-}F1} = \frac{1}{K}\sum_{c=1}^{K} F_{1,c}.$$

## 6. Why $F_1$ uses the harmonic mean — and why noise shifts Macro-F1 more than Accuracy

1. **Harmonic mean punishes lopsided trade-offs:** If a class gets $\operatorname{Prec}_c = 1.00$ and $\operatorname{Rec}_c = 0.02$, the arithmetic mean is a misleading $0.51$, whereas the harmonic mean collapses to $F_{1,c} = 2(1)(0.02)/1.02 = 0.039$.
2. **Behaviour on open-set noise (definitional analysis from Step 1):** On a label-independent image, predicting class $c$ with probability $q_c$ contributes $\sum_c q_c p_c \in [10.22\%, 11.64\%]$ to Accuracy — nearly flat even if the model dumps *all* noisy images into class `g`!
3. By contrast, dumping all noisy images into class `g` piles false positives $\text{FP}_g$ onto one class while sparing the other 8 classes — changing $\text{Prec}_g$, $F_{1,g}$, and Macro-F1 much more sharply depending on the prediction mix $q$.

## 7. Worked example (illustrative 3-class matrix verified against `sklearn`)

Take an illustrative 3-class balanced matrix ($N = 300$, 100 per class):
$$C = \begin{pmatrix} 88 & 7 & 5 \\ 6 & 86 & 8 \\ 5 & 6 & 89 \end{pmatrix}.$$
- **Accuracy:** $(88 + 86 + 89) / 300 = 263 / 300 = \mathbf{87.67\%}$.
- **Class `a`:** $\text{TP} = 88$, row $= 100$, col $= 99 \implies \text{Rec} = 88.0\%$, $\text{Prec} = 88/99 = 88.89\%$, $F_{1,a} = 176 / 199 = \mathbf{88.44\%}$.
- **Class `b`:** $\text{TP} = 86$, row $= 100$, col $= 99 \implies F_{1,b} = 172 / 199 = \mathbf{86.43\%}$.
- **Class `c`:** $\text{TP} = 89$, row $= 100$, col $= 102 \implies F_{1,c} = 178 / 202 = \mathbf{88.12\%}$.
- **Macro-F1:** $(88.44 + 86.43 + 88.12) / 3 = \mathbf{87.66\%}$ (nearly identical to accuracy because classes are balanced!).

## 8. Try it: Confusion Matrix → Accuracy vs Macro-F1 Calculator

<section class="widget-card" data-widget="cm-calc">
  <div class="widget-head">
    <h3>Interactive Confusion Matrix Calculator</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Click <i>Imbalanced collapse</i> (where Class c is rare and completely missed). Watch how high Accuracy stays while Macro-F1 plummets!</p>
  <div class="widget-controls">
    <button type="button" class="btn" data-cm-preset="88,7,5,6,86,8,5,6,89">Balanced realistic</button>
    <button type="button" class="btn" data-cm-preset="95,5,0,5,95,0,10,10,0">Imbalanced collapse</button>
    <button type="button" class="btn" data-cm-preset="90,0,10,0,90,10,0,0,100">Noise dumped on c</button>
  </div>
  <div class="table-wrap">
    <table class="cm-table">
      <tr><th>True \ Pred</th><th>Pred a</th><th>Pred b</th><th>Pred c</th></tr>
      <tr><th>True a</th><td><input type="number" min="0" value="88" data-cm="0,0" aria-label="True a Pred a"></td><td><input type="number" min="0" value="7" data-cm="0,1" aria-label="True a Pred b"></td><td><input type="number" min="0" value="5" data-cm="0,2" aria-label="True a Pred c"></td></tr>
      <tr><th>True b</th><td><input type="number" min="0" value="6" data-cm="1,0" aria-label="True b Pred a"></td><td><input type="number" min="0" value="86" data-cm="1,1" aria-label="True b Pred b"></td><td><input type="number" min="0" value="8" data-cm="1,2" aria-label="True b Pred c"></td></tr>
      <tr><th>True c</th><td><input type="number" min="0" value="5" data-cm="2,0" aria-label="True c Pred a"></td><td><input type="number" min="0" value="6" data-cm="2,1" aria-label="True c Pred b"></td><td><input type="number" min="0" value="89" data-cm="2,2" aria-label="True c Pred c"></td></tr>
    </table>
  </div>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> When classes are balanced (like our 1.14 ratio), accuracy and macro-F1 move together; macro-F1 and the confusion matrix still stay essential diagnostics to catch any neglected class.</p>
</section>

## 9. Runnable Python code

```python
import numpy as np
from sklearn.metrics import accuracy_score, f1_score

cm = np.array([[88, 7, 5], [6, 86, 8], [5, 6, 89]])
y_true = np.repeat([0, 1, 2], cm.sum(axis=1))
y_pred = np.concatenate([np.repeat([0, 1, 2], row) for row in cm])
print(f"acc={accuracy_score(y_true, y_pred)*100:.2f}%, macro_f1={f1_score(y_true, y_pred, average='macro')*100:.2f}%")
# acc=87.67%, macro_f1=87.66%
```

## 10. Common misconceptions

- **"Macro-F1 is always better than accuracy."** On balanced classes (ratio $1.14$), [Chollet & Watson (2025, §6.4)](../references.html#ref-chollet2025) recommend accuracy — plus Cell 3 must report accuracy and our noise analysis favours accuracy.
- **"Micro-F1 is different from accuracy in single-label multi-class classification."** No! Every false positive for one class is a false negative for another, so $\text{Micro-Prec} = \text{Micro-Rec} = \text{Micro-F1} = \text{Accuracy}$ identically.

## 11. Exercises

<details>
<summary>Exercise 1: Verify algebraically that $F_{1,c} = \frac{2\,\text{TP}_c}{2\,\text{TP}_c + \text{FP}_c + \text{FN}_c}$.</summary>

Substitute $\text{Prec} = \text{TP}/(\text{TP}+\text{FP})$ and $\text{Rec} = \text{TP}/(\text{TP}+\text{FN})$ into $\frac{2}{\text{Prec}^{-1} + \text{Rec}^{-1}}$:
$$F_1 = \frac{2}{\frac{\text{TP}+\text{FP}}{\text{TP}} + \frac{\text{TP}+\text{FN}}{\text{TP}}} = \frac{2\,\text{TP}}{2\,\text{TP} + \text{FP} + \text{FN}}.$$

</details>

<details>
<summary>Exercise 2: In a 9-class balanced problem where a broken model always predicts class `g` (share $11.64\%$), what is its Accuracy vs Macro-F1?</summary>

Accuracy $= 11.64\%$. For class `g`, $\text{Rec}_g = 1.0, \text{Prec}_g = 0.1164 \implies F_{1,g} = 2(0.1164)/1.1164 = 20.85\%$, while the other 8 classes get $F_1 = 0\%$, giving $\text{Macro-F1} = 20.85\% / 9 = 2.32\%$.

</details>

## 12. Sources

[Chollet & Watson (2025, §6.4)](../references.html#ref-chollet2025).
