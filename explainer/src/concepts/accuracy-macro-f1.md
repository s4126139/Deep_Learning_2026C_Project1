---
title: Accuracy vs Macro-F1 & the Confusion Matrix
topic: metrics
step_link: step-1.html
step_label: Step 1
one_line: Deriving accuracy, precision, recall, F1, and macro-F1 from the confusion matrix, and why accuracy is our primary metric on balanced classes.
prereqs: probability-random-variables
plain: Accuracy is the share of images a model gets right. Macro-F1 scores each class separately and then averages, so every class counts equally. When the classes are nearly the same size, as here, accuracy is a fair summary.
---

## 1. Why it matters here

In [Step 1](../step-1.html), the student chose **classification accuracy** as our primary ranking metric ([Chollet & Watson, 2025, §6.4](../references.html#ref-chollet2025)), keeping **macro-F1**, per-class recall, and the $9 \times 9$ confusion matrix as Tier 3 diagnostics. Two properties of our data drove that decision: our nine classes are nearly balanced (ratio $1.14$), and on the $\approx 10\%$ label-independent noisy slice, expected accuracy stays within $10.22\%\text{–}11.64\%$ regardless of the model's prediction mix (so overall accuracy shifts by at most $\approx 0.14\text{ pp}$), whereas macro-F1 depends on that prediction mix far more.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

A **confusion matrix** $C$ is a $K \times K$ table where row $i$ is the true class and column $j$ is the predicted class. Every correct prediction sits on the main diagonal $C_{ii}$; every mistake sits off-diagonal $C_{ij}$ ($i \ne j$), immediately revealing *which* classes get confused (for example classes `f` and `k`, whose streaks run diagonally with unwrapped medians only $0.6^\circ$ apart: $139.0^\circ$ versus $139.6^\circ$!).

<figure>
<svg viewBox="0 0 600 248" role="img" aria-label="The 3 by 3 confusion matrix of the worked example: rows are true classes a, b, c and columns predicted classes. The diagonal 88, 86, 89 holds the correct predictions. Row c sums to 100 true c images, the recall denominator; column c sums to 102 images predicted c, the precision denominator. Accuracy is 263 of 300 = 87.67%, recall of c 89/100 = 89.0%, precision of c 89/102 = 87.25%, F1 of c 178/202 = 88.12%.">
<rect x="78" y="128" width="212" height="38" fill="#eef7f1"/>
<rect x="182" y="52" width="52" height="158" fill="#f0f2f5"/>
<rect x="81" y="55" width="46" height="32" rx="4" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
<rect x="133" y="93" width="46" height="32" rx="4" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
<rect x="185" y="131" width="46" height="32" rx="4" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
<line x1="78" y1="52" x2="234" y2="52" stroke="#d6dce6"/>
<line x1="78" y1="52" x2="78" y2="166" stroke="#d6dce6"/>
<line x1="78" y1="90" x2="234" y2="90" stroke="#d6dce6"/>
<line x1="130" y1="52" x2="130" y2="166" stroke="#d6dce6"/>
<line x1="78" y1="128" x2="234" y2="128" stroke="#d6dce6"/>
<line x1="182" y1="52" x2="182" y2="166" stroke="#d6dce6"/>
<line x1="78" y1="166" x2="234" y2="166" stroke="#d6dce6"/>
<line x1="234" y1="52" x2="234" y2="166" stroke="#d6dce6"/>
<rect x="78" y="52" width="156" height="114" fill="none" stroke="#4a5568" stroke-width="1.2"/>
<text x="104.0" y="76" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">88</text>
<text x="156.0" y="76" text-anchor="middle" font-size="13" fill="#1b202b">7</text>
<text x="208.0" y="76" text-anchor="middle" font-size="13" fill="#1b202b">5</text>
<text x="104.0" y="114" text-anchor="middle" font-size="13" fill="#1b202b">6</text>
<text x="156.0" y="114" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">86</text>
<text x="208.0" y="114" text-anchor="middle" font-size="13" fill="#1b202b">8</text>
<text x="104.0" y="152" text-anchor="middle" font-size="13" fill="#1b202b">5</text>
<text x="156.0" y="152" text-anchor="middle" font-size="13" fill="#1b202b">6</text>
<text x="208.0" y="152" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">89</text>
<text x="156.0" y="22" text-anchor="middle" font-size="11.5" font-weight="700" fill="#4a5263">predicted class</text>
<text x="104.0" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">a</text>
<text x="68" y="76" text-anchor="end" font-size="12" font-weight="700" fill="#1b202b">a</text>
<text x="156.0" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">b</text>
<text x="68" y="114" text-anchor="end" font-size="12" font-weight="700" fill="#1b202b">b</text>
<text x="208.0" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">c</text>
<text x="68" y="152" text-anchor="end" font-size="12" font-weight="700" fill="#1b202b">c</text>
<text x="24" y="109.0" text-anchor="middle" font-size="11.5" font-weight="700" fill="#4a5263" transform="rotate(-90 24 109.0)">true class</text>
<text x="266" y="44" text-anchor="middle" font-size="11" fill="#4a5263">row Σ</text>
<text x="266" y="76" text-anchor="middle" font-size="12.5" fill="#4a5263">100</text>
<text x="266" y="114" text-anchor="middle" font-size="12.5" fill="#4a5263">100</text>
<text x="266" y="152" text-anchor="middle" font-size="12.5" fill="#1e6b43" font-weight="700">100</text>
<text x="68" y="196" text-anchor="end" font-size="11" fill="#4a5263">col Σ</text>
<text x="104.0" y="196" text-anchor="middle" font-size="12.5" fill="#4a5263">99</text>
<text x="156.0" y="196" text-anchor="middle" font-size="12.5" fill="#4a5263">99</text>
<text x="208.0" y="196" text-anchor="middle" font-size="12.5" fill="#4a5568" font-weight="700">102</text>
<text x="266" y="196" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">300</text>
<text x="266" y="212" text-anchor="middle" font-size="11" fill="#4a5263">N</text>
<rect x="77.5" y="128" width="213" height="38" fill="none" stroke="#1e6b43" stroke-width="1.6" stroke-dasharray="5,3"/>
<rect x="182" y="51.5" width="52" height="159" fill="none" stroke="#4a5568" stroke-width="1.6" stroke-dasharray="2,3"/>
<line x1="312" y1="30" x2="312" y2="232" stroke="#d6dce6"/>
<text x="326" y="44" font-size="12.5" font-weight="700" fill="#005ab5">Accuracy = 263 / 300 = 87.67%</text>
<text x="326" y="62" font-size="11.5" fill="#4a5263">diagonal (88 + 86 + 89) ÷ all N images</text>
<text x="326" y="96" font-size="12.5" font-weight="700" fill="#1e6b43">Recall<tspan baseline-shift="sub" font-size="75%">c</tspan> = 89 / 100 = 89.0%</text>
<text x="326" y="114" font-size="11.5" fill="#4a5263">÷ row c: the 100 images truly c</text>
<text x="326" y="148" font-size="12.5" font-weight="700" fill="#4a5568">Precision<tspan baseline-shift="sub" font-size="75%">c</tspan> = 89 / 102 = 87.25%</text>
<text x="326" y="166" font-size="11.5" fill="#4a5263">÷ column c: the 102 images called c</text>
<text x="326" y="200" font-size="12.5" font-weight="700" fill="#a85400">F<tspan baseline-shift="sub" font-size="75%">1,c</tspan> = 178 / 202 = 88.12%</text>
<text x="326" y="218" font-size="11.5" fill="#4a5263">2 × 89 ÷ (row c + column c)</text>
</svg>
<figcaption>All classification metrics read straight off the confusion matrix $C$: accuracy uses the diagonal and $N$, while class `c`'s recall divides by its row and its precision by its column.</figcaption>
</figure>

## 4. Schematic

Notice the exact structural difference: **Accuracy** weights every *image* equally, whereas **Macro-F1** weights every *class* equally regardless of class count.

<figure>
<svg viewBox="0 0 600 294" role="img" aria-label="Two strips built from the same matrix. Accuracy strip: each class column is as wide as its share of images, 100/300, and filled to its recall, 88%, 86%, 89%; the filled area is 87.67%. Macro-F1 strip: each class column is one third wide and filled to its F1, 88.44%, 86.43%, 88.12%; the filled area is 87.66%. With equal class sizes the columns have equal widths in both strips, so the two scores nearly match.">
<text x="48" y="30" font-size="12.5" font-weight="700" fill="#005ab5">Accuracy: every image is one vote</text>
<text x="48" y="46" font-size="11.5" fill="#4a5263">column width = row total / N = 100 / 300; height = recall</text>
<rect x="48" y="56" width="372" height="70" fill="#ffffff" stroke="#8a94a6"/>
<text x="42" y="60" text-anchor="end" font-size="11" fill="#4a5263">100%</text>
<text x="42" y="130" text-anchor="end" font-size="11" fill="#4a5263">0%</text>
<rect x="48.0" y="64.4" width="124.0" height="61.6" fill="#cfe0f3" stroke="#005ab5" stroke-width="1.2"/>
<text x="110.0" y="143" text-anchor="middle" font-size="11.5" fill="#1b202b">a: 88 / 100</text>
<rect x="172.0" y="65.8" width="124.0" height="60.2" fill="#cfe0f3" stroke="#005ab5" stroke-width="1.2"/>
<text x="234.0" y="143" text-anchor="middle" font-size="11.5" fill="#1b202b">b: 86 / 100</text>
<rect x="296.0" y="63.7" width="124.0" height="62.3" fill="#cfe0f3" stroke="#005ab5" stroke-width="1.2"/>
<text x="358.0" y="143" text-anchor="middle" font-size="11.5" fill="#1b202b">c: 89 / 100</text>
<line x1="48" y1="64.6" x2="430" y2="64.6" stroke="#1b202b" stroke-width="1.4" stroke-dasharray="5,3"/>
<text x="436" y="69.6" font-size="15" font-weight="700" fill="#005ab5">87.67%</text>
<text x="436" y="87.6" font-size="11.5" fill="#4a5263">Σ width × height</text>
<text x="48" y="170" font-size="12.5" font-weight="700" fill="#a85400">Macro-F1: every class is one vote</text>
<text x="48" y="186" font-size="11.5" fill="#4a5263">column width = 1 / K = 1 / 3; height = F<tspan baseline-shift="sub" font-size="75%">1</tspan></text>
<rect x="48" y="196" width="372" height="70" fill="#ffffff" stroke="#8a94a6"/>
<text x="42" y="200" text-anchor="end" font-size="11" fill="#4a5263">100%</text>
<text x="42" y="270" text-anchor="end" font-size="11" fill="#4a5263">0%</text>
<rect x="48.0" y="204.1" width="124.0" height="61.9" fill="#f6dfc0" stroke="#a85400" stroke-width="1.2"/>
<text x="110.0" y="283" text-anchor="middle" font-size="11.5" fill="#1b202b">a: F<tspan baseline-shift="sub" font-size="75%">1</tspan> 88.44%</text>
<rect x="172.0" y="205.5" width="124.0" height="60.5" fill="#f6dfc0" stroke="#a85400" stroke-width="1.2"/>
<text x="234.0" y="283" text-anchor="middle" font-size="11.5" fill="#1b202b">b: F<tspan baseline-shift="sub" font-size="75%">1</tspan> 86.43%</text>
<rect x="296.0" y="204.3" width="124.0" height="61.7" fill="#f6dfc0" stroke="#a85400" stroke-width="1.2"/>
<text x="358.0" y="283" text-anchor="middle" font-size="11.5" fill="#1b202b">c: F<tspan baseline-shift="sub" font-size="75%">1</tspan> 88.12%</text>
<line x1="48" y1="204.6" x2="430" y2="204.6" stroke="#1b202b" stroke-width="1.4" stroke-dasharray="5,3"/>
<text x="436" y="209.6" font-size="15" font-weight="700" fill="#a85400">87.66%</text>
<text x="436" y="227.6" font-size="11.5" fill="#4a5263">Σ width × height</text>
</svg>
<figcaption>Accuracy is the filled area when each class column is as wide as its share of the images; macro-F1 is the filled area when every column is $1/K$ wide. Equal class sizes give equal widths, so the two areas nearly match.</figcaption>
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
  <p class="w-what">A table of a model's answers on 3 classes (a confusion matrix: rows are the true class, columns the predicted class) and two bars that turn it into scores. It answers when accuracy, which counts images, and macro-F1, which counts classes, tell different stories.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Imbalanced collapse</b>, or type new counts into the table: both bars and both scores redraw.</li>
      <li>Compare the two bars: the filled area is the score, and a badly handled class takes more area away from the macro-F1 bar when it has few images.</li>
      <li>Click a class column in either bar to trace that class; open <i>More controls</i> and press <b>Play</b> to add the classes to both sums one at a time.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>Recall</dt><dd>Of the images that truly are class c, the share the model labelled c (its row).</dd>
        <dt>Precision</dt><dd>Of the images the model labelled c, the share that truly are c (its column).</dd>
        <dt>F1, macro-F1</dt><dd>F1 combines precision and recall into one score per class; macro-F1 is the plain average of the classes' F1, so each class counts one third.</dd>
        <dt>N, K</dt><dd>N is the number of images (the bottom-right total); K = 3 is the number of classes.</dd>
        <dt>Row Σ, Col Σ</dt><dd>Row totals: the images of each true class. Column totals: the images given each predicted label.</dd>
        <dt>Area, so far</dt><dd>A bar's score is its filled area; while classes are being added, the figure on the right is the area summed so far.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-cm-preset="88,7,5,6,86,8,5,6,89">Balanced realistic</button>
    <button type="button" class="btn" data-cm-preset="95,5,0,5,95,0,10,10,0">Imbalanced collapse</button>
    <button type="button" class="btn" data-cm-preset="90,0,10,0,90,10,0,0,100">Noise dumped on c</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls" role="group" aria-label="Add classes to the sums">
      <button type="button" class="btn" data-cm-step="-1">◀ Prev</button>
      <button type="button" class="btn" data-cm-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-cm-step="1">Next ▶</button>
    </div>
    <p class="cm-check" aria-live="polite"></p>
  </details>
  <div class="cm-layout">
    <div class="table-wrap">
      <table class="cm-table">
        <tr><th>True \ Pred</th><th>Pred a</th><th>Pred b</th><th>Pred c</th><th class="cm-sumhead">Row Σ</th></tr>
        <tr><th>True a</th><td><input type="number" min="0" value="88" data-cm="0,0" aria-label="True a Pred a"></td><td><input type="number" min="0" value="7" data-cm="0,1" aria-label="True a Pred b"></td><td><input type="number" min="0" value="5" data-cm="0,2" aria-label="True a Pred c"></td><td class="cm-sum" data-cm-row="0">100</td></tr>
        <tr><th>True b</th><td><input type="number" min="0" value="6" data-cm="1,0" aria-label="True b Pred a"></td><td><input type="number" min="0" value="86" data-cm="1,1" aria-label="True b Pred b"></td><td><input type="number" min="0" value="8" data-cm="1,2" aria-label="True b Pred c"></td><td class="cm-sum" data-cm-row="1">100</td></tr>
        <tr><th>True c</th><td><input type="number" min="0" value="5" data-cm="2,0" aria-label="True c Pred a"></td><td><input type="number" min="0" value="6" data-cm="2,1" aria-label="True c Pred b"></td><td><input type="number" min="0" value="89" data-cm="2,2" aria-label="True c Pred c"></td><td class="cm-sum" data-cm-row="2">100</td></tr>
        <tr><th class="cm-sumhead">Col Σ</th><td class="cm-sum" data-cm-col="0">99</td><td class="cm-sum" data-cm-col="1">99</td><td class="cm-sum" data-cm-col="2">102</td><td class="cm-sum cm-total" data-cm-total>300</td></tr>
      </table>
    </div>
    <div class="cm-plot" tabindex="0" aria-label="Accuracy and macro-F1 strips. Click a class column, or use the left and right arrow keys, to trace that class.">
      <svg class="cm-svg" role="img" aria-label="Accuracy strip with class columns as wide as their share of images and filled to their recall, above a macro-F1 strip with equal-width class columns filled to their F1"></svg>
    </div>
  </div>
  <p class="w-legend"><span><i class="sw" style="--c:var(--train-bd)"></i>blue cells: correct answers (true class = predicted class)</span><span><i class="sw" style="--c:#cfe6d7"></i>green cells: the traced class's row</span><span><i class="sw" style="--c:var(--test-bd)"></i>grey cells: its column</span><span><i class="sw box" style="--c:var(--ink)"></i>black box: the traced class in each bar</span><span><i class="sw dash" style="--c:var(--ink)"></i>dashed line: the bar's average height, the score</span><span><i class="sw box dotted" style="--c:#8a94a6"></i>dotted outline: a class not yet added</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Click <i>Imbalanced collapse</i>: class c shrinks to 20 images and every one is missed. Which strip loses more area: accuracy, where c's column is only 20/220 wide, or macro-F1, where every class column is 1/3 wide? Then press <i>Play</i> to add the classes to both sums one column at a time.</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> Accuracy is $\sum_c (\text{row}_c / N)\,\operatorname{Rec}_c$, so a rare class gets a thin column and its failure barely dents the score; macro-F1 gives every class the same $1/K$ column. When classes are balanced (in our data the largest class is 1.14 times the smallest), the widths match and accuracy and macro-F1 move together; macro-F1 and the confusion matrix still stay essential diagnostics to catch any neglected class.</p>
  <p class="w-why"><b>Why this matters for the project:</b> our nine classes are nearly balanced, so accuracy, the score the project ranks on, and macro-F1 move together; macro-F1 and the confusion matrix stay as checks that no class is neglected.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> accuracy and macro-F1 from scikit-learn for the balanced example matrix, confirming the hand calculation.</p>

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
