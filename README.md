<div align="center">

<h1>🧪 ML Lab XI</h1>

<p><em>Machine learning, made playable.</em><br>
An interactive, scrollable textbook lab for <strong>CBSE Class 11 Artificial Intelligence (843), Unit 6 — Machine Learning Algorithms</strong>.<br>
Six labs, 18 quick checks, one exam-ready chapter. Built from the Class 11 AI Student Handbook, pp. 99–116.</p>

<a href="https://avdh512.github.io/ml-lab-xi/">
  <img src="https://img.shields.io/badge/%E2%96%B6%20OPEN%20THE%20LAB-GitHub%20Pages-3556e8?style=for-the-badge&logo=github&logoColor=white" height="40" alt="Open the lab">
</a>
<a href="https://ml-lab-xi.surge.sh">
  <img src="https://img.shields.io/badge/MIRROR-Surge-8a5cf6?style=for-the-badge&logo=lightning&logoColor=white" height="40" alt="Surge mirror">
</a>
<a href="https://github.com/Avdh512/ml-lab-xi">
  <img src="https://img.shields.io/badge/SOURCE-GitHub-181717?style=for-the-badge&logo=github&logoColor=white" height="40" alt="Source">
</a>

<br>

<img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=600&size=19&pause=1100&color=F5C84B&center=true&vCenter=true&width=620&lines=draw+the+line+%C2%B7+let+K+vote+%C2%B7+find+the+clusters;no+labels%3F+no+problem;train+a+bot+with+rewards;then+quiz+yourself+before+the+exam" alt="typing animation">

<br>

<img src="assets/hero.webp" width="900" alt="ML Lab XI — Machine learning, made playable">

<br>

<img src="assets/demo.gif" width="720" alt="ML Lab XI demo — line fitter, KNN and Reward Runner in motion">

<br>
<sub><b>In motion:</b> snap the line, change K, then train a bot — captured from the live page.</sub>

<br><br>

<a href="https://avdh512.github.io/ml-lab-xi/"><b>Live</b></a> &nbsp;·&nbsp;
<a href="https://ml-lab-xi.surge.sh"><b>Mirror</b></a> &nbsp;·&nbsp;
<a href="https://github.com/Avdh512/ml-lab-xi"><b>Source</b></a> &nbsp;·&nbsp;
<a href="README.md"><b>README</b></a>

<br><br>

![License](https://img.shields.io/badge/license-MIT-2ea44f?style=for-the-badge)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen?style=for-the-badge)
![Vanilla JS](https://img.shields.io/badge/vanilla-JS-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)
![Labs](https://img.shields.io/badge/interactive_labs-6-f5c84b?style=for-the-badge)
![CBSE](https://img.shields.io/badge/CBSE-Class_11_AI_843-0f3d2e?style=for-the-badge)
![Stars](https://img.shields.io/github/stars/Avdh512/ml-lab-xi?style=for-the-badge&color=f5c84b)

</div>

---

<div align="center">

> **“Tell me and I forget. Teach me and I remember. Involve me and I learn.”**

</div>

---

## 🧪 What it is

A chapter that behaves like a lab bench. Instead of reading definitions and imagining the graphs, you:

- flip between **traditional rules** and **a learning algorithm**
- watch **Pearson’s r** change as the scatter cloud changes
- **drag data points** and snap the least-squares line into place
- move a new student around a **KNN** feature space and change **K**
- press through **K-Means** one step at a time until it converges
- train a delivery bot with **rewards and penalties**, then watch its learned policy run

All of it is one static site: **HTML + CSS + vanilla JavaScript**, with no build step, no frameworks, no API keys and no tracking.

![The six interactive labs](assets/labs-grid.webp)

---

## 📚 What’s inside

| Section | What you can play with |
|---|---|
| **01 · In a nutshell** | Rules-vs-patterns pipeline, overfitting toggle, everyday ML applications |
| **02 · Three ways to learn** | Six-scenario sorter for supervised / unsupervised / reinforcement |
| **03 · Regression** | Correlation explorer, Pearson’s r, worked example, draggable line fitter, squared residuals, least squares |
| **04 · Classification & KNN** | Waste-bin example, regression-or-classification checks, four classification types, KNN playground with decision regions |
| **05 · Clustering & K-Means** | Fruit-stall feature switcher, four clustering families, step-through K-Means, centroids and inertia |
| **06 · Reinforcement learning** | Q-learning Reward Runner — train 300 runs, inspect the policy, run the bot |
| **07 · Revision studio** | Cheat sheet, formula wall, KNN vs K-Means, six exam traps, 8-question explained quiz, glossary |

Also included:

- 🎙️ **Scroll-following narrator captions** — previous / next and read-aloud
- 🎵 **A generated study beat** — Web Audio API, no audio files
- 🧭 Chapter map, scroll progress and active-section highlighting
- ⌨️ Keyboard support for plots, sliders and the quiz
- 📱 Responsive from **320 px** phones up to wide desktops
- 🌿 Reduced-motion support, visible focus states and labelled controls
- 📴 **Works offline** — open `index.html` and everything runs locally

---

## 🎛️ The six labs

| Lab | The idea |
|---|---|
| **01 · Rules vs patterns** | Flip a spam filter between hand-written rules and a learned model. See why generalisation wins. |
| **02 · Correlation explorer** | Strong positive → weak positive → zero → weak negative → strong negative. The point cloud, `r`, the trend line and the explanation all move together. |
| **03 · Line fitter** | Drag points, change slope and intercept, watch squared residuals grow and shrink, then snap to the least-squares solution. |
| **04 · KNN playground** | A new student, 24 labelled neighbours, K = 1…9 and live decision regions. Small K gets jagged; large K smooths out. |
| **05 · K-Means sorter** | 36 unlabelled shoppers, K = 2…5, a step-through assign ↔ move loop, live inertia and a convergence stamp. |
| **06 · Reward Runner** | A 5×4 grid, two spill traps, one goal. Train 300 Q-learning episodes, inspect the learned arrows, then run the bot. |

---

## 🚀 Run it

```bash
git clone https://github.com/Avdh512/ml-lab-xi.git
cd ml-lab-xi
start index.html        # Windows
# or
python -m http.server 8000
```

> No `npm install`, no build step. The whole chapter is `index.html` + `styles.css` + `app.js`.

---

## 🌍 Live

| | URL |
|---|---|
| **Primary — GitHub Pages** | **[avdh512.github.io/ml-lab-xi](https://avdh512.github.io/ml-lab-xi/)** |
| **Mirror — Surge** | **[ml-lab-xi.surge.sh](https://ml-lab-xi.surge.sh)** |
| **Source** | **[github.com/Avdh512/ml-lab-xi](https://github.com/Avdh512/ml-lab-xi)** |

Deploy the exact same folder:

```bash
# GitHub Pages: push to main, enable Pages for the root folder
git push origin main

# Surge mirror
npx surge . ml-lab-xi.surge.sh
```

---

## 🛠 Under the hood

- **Charts** — hand-drawn Canvas 2D: scatter plots, regression line, residual squares, decision regions, centroids and the grid world
- **Interaction** — pointer events for dragging points and the KNN query, range sliders, keyboard nudges and ARIA live regions
- **K-Means** — real assign → mean-update loop with inertia, empty-cluster rescue and centroid tweening
- **Q-learning** — actual tabular Q-learning in the browser: α = 0.5, γ = 0.92, ε decays from 0.90 → 0.05
- **Music** — a small Web Audio synthesizer: pads, bass, plucks, kick, snare and hats, scheduled on an 84 BPM grid
- **Type** — local system fonts only: Sitka / Georgia, Segoe UI, Bahnschrift and Consolas
- **Visual direction** — editorial “bookshop” warmth + instrumentation-lab rigour, chosen from the Impeccable gallery
- **Zero dependencies** — no framework, no package install, no external assets required to run

### Files

```text
index.html        the full chapter
styles.css        design system, layout, components, responsive rules
app.js            labs, navigation, captions, quiz and generated music
assets/           README preview images
README.md         this file
LICENSE           MIT
```

---

## 📝 Chapter coverage

This companion follows **Unit 6: Machine Learning Algorithms** from the CBSE Class 11 AI Student Handbook:

| Handbook pages | Topic |
|---|---|
| pp. 99–100 | Machine learning in a nutshell · types of ML · challenges |
| pp. 101–108 | Correlation · Pearson’s r · regression · least squares · linear regression |
| pp. 108–112 | Classification · types · K-Nearest Neighbours |
| pp. 113–116 | Clustering · clustering methods · K-Means |
| p. 100 | Reinforcement learning overview and agent–environment loop |

The datasets, marks, shoppers and grid-world are synthetic and illustrative. **This is an independent revision tool, not an official CBSE publication.** Always cross-check with your textbook.

---

## 📄 License

MIT — see [LICENSE](LICENSE).

---

<div align="center">

**Made with care by [Avdh512](https://github.com/Avdh512)**

<a href="https://opencode.ai"><img src="https://img.shields.io/badge/Built_with-OpenCode-111111?style=for-the-badge&logo=terminal&logoColor=white" alt="OpenCode"></a>
<a href="https://deepseek.com"><img src="https://img.shields.io/badge/Model-DeepSeek_V4.1_Flash-4D6BFE?style=for-the-badge&logo=openai&logoColor=white" alt="DeepSeek V4.1 Flash"></a>

<br><br>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F3D2E,100:F5C84B&height=90&section=footer" width="100%" alt="footer">

<sub>“Every model is a hypothesis. Play until it proves itself.”</sub>

</div>
