---
layout: paper
permalink: /fm-siren/
title: "FM-SIREN & FM-FINER: Implicit Neural Representation Using Nyquist-based Orthogonality"
description: Giving each neuron its own frequency cuts redundant features by about half and reconstructs signals more accurately.
keywords: implicit neural representations, SIREN, FINER, Nyquist, periodic activations
og_image: https://malsakabi.com/assets/img/fm-siren/share.jpg
nav: false
mesh: true # loads the 3D viewer
sitemap: false # remove once the page is linked from the publications list
venue: Transactions on Machine Learning Research (TMLR), 2026
authors:
  - name: Mohammed Alsakabi
    url: /
    mark: 1
  - name: Wael Mobeirek
    url: https://www.waelmobeirek.com/
    mark: 2
  - name: John M. Dolan
    url: https://www.ri.cmu.edu/ri-faculty/john-m-dolan/
    mark: 1
  - name: Ozan K. Tonguz
    url: https://www.ece.cmu.edu/directory/bios/tonguz-ozan.html
    mark: 1
affiliations: <sup>1</sup> Carnegie Mellon University &nbsp; <sup>2</sup> Google
links: # add the code link here when it is public
  - name: Paper
    url: https://arxiv.org/pdf/2509.23438
    icon: fas fa-file-pdf
  - name: arXiv
    url: https://arxiv.org/abs/2509.23438
    icon: arxiv
  - name: BibTeX
    url: "#bibtex"
    icon: fas fa-quote-right
  - name: Google Research
    url: https://research.google/pubs/fm-siren-fm-finer-implicit-neural-representation-using-nyquist-based-orthogonality/
    icon: fas fa-flask
---

<div class="shots" style="--cols: 3">
{% include paper/shot.html img="fm-siren/cameraman-gt.webp" method="Ground truth" alt="Original photo of a man looking through a camera on a tripod" w="559" h="559" eager=true %}
{% include paper/shot.html img="fm-siren/cameraman-dst.webp" method="DST" score="22.70 dB" alt="Reconstruction with visible grid-like ripples" w="559" h="559" eager=true %}
{% include paper/shot.html img="fm-siren/cameraman-siren.webp" method="SIREN" score="19.35 dB" alt="Very blurred reconstruction where only the outline is visible" w="559" h="559" eager=true %}
{% include paper/shot.html img="fm-siren/cameraman-finer.webp" method="FINER" score="21.28 dB" alt="Blurred reconstruction without the tripod or face details" w="559" h="559" eager=true %}
{% include paper/shot.html img="fm-siren/cameraman-fm-siren.webp" method="FM-SIREN" score="23.55 dB" alt="Sharper reconstruction showing the face, camera and tripod" w="559" h="559" eager=true %}
{% include paper/shot.html img="fm-siren/cameraman-fm-finer.webp" method="FM-FINER" score="24.25 dB" alt="Sharpest reconstruction, showing the face, camera, tripod and background" w="559" h="559" eager=true %}
</div>

<p class="paper-note">The cameraman image rebuilt by single-layer networks and by the classical Discrete Sine Transform (DST), with the PSNR of each. Higher is better. Select any figure to enlarge it. Original photo: <a href="https://sipi.usc.edu/database/">USC-SIPI Image Database</a>.</p>

## Abstract

Existing periodic activation-based implicit neural representation (INR) networks, such as SIREN and FINER, suffer from hidden feature redundancy, where neurons within a layer capture overlapping frequency components due to the use of a fixed frequency multiplier. This redundancy limits the expressive capacity of multilayer perceptrons (MLPs). Drawing inspiration from classical signal processing methods such as the Discrete Sine Transform (DST), in this paper, we propose FM-SIREN and FM-FINER, which assign Nyquist-informed, neuron-specific frequency multipliers to periodic activations. Contrary to existing approaches, our design introduces frequency diversity without requiring hyperparameter tuning or additional network depth. This simple yet principled approach reduces the redundancy of features by nearly 50% and consistently improves signal reconstruction across diverse INR tasks, such as fitting 1D audio, 2D image and 3D shape, and video, outperforming their baseline counterparts while maintaining efficiency.

## Key idea: a different frequency for every neuron

SIREN and FINER multiply the input of every neuron in a layer by the same number, so many neurons end up learning overlapping frequencies. We spread the multipliers evenly instead, from low frequencies up to the highest one the signal's sampling rate can hold, its Nyquist frequency. For neuron $$m$$ of $$M$$ and a signal whose longest side has $$D$$ samples:

$$
\begin{aligned}
\beta_m^{\text{FM-SIREN}} &= \frac{m}{M} \cdot \frac{D}{2} \\[4pt]
\beta_m^{\text{FM-FINER}} &= \frac{m}{M} \cdot \frac{D}{4}
\end{aligned}
$$

FM-FINER uses half the range because FINER's activation can double its own frequency.

<figure class="nets">
<div class="nets-row">
<div class="nets-source"><p class="nets-head">Before</p><p>One fixed multiplier, shared by every neuron in the layer.</p></div>
<div class="nets-net">
{% include paper/fm-siren/net-siren.html %}
<p><span class="method siren">SIREN</span></p>
</div>
<div class="nets-net">
{% include paper/fm-siren/net-finer.html %}
<p><span class="method finer">FINER</span></p>
</div>
</div>
<div class="nets-row">
<div class="nets-source"><p class="nets-head">Ours</p><img src="{{ '/assets/img/fm-siren/signal.webp' | relative_url }}" alt="Photo of a lighthouse divided into a grid of samples" width="476" height="476" loading="lazy"><p>The signal’s size sets the range, and each neuron gets its own multiplier.</p></div>
<div class="nets-net">
{% include paper/fm-siren/net-fm-siren.html %}
<p><span class="method fm-siren">FM-SIREN <span class="ours">(our work)</span></span></p>
</div>
<div class="nets-net">
{% include paper/fm-siren/net-fm-finer.html %}
<p><span class="method fm-finer">FM-FINER <span class="ours">(our work)</span></span></p>
</div>
</div>
<figcaption class="paper-note">One layer of each network. The wave in each circle is that neuron’s activation function, leaving out the learned weights. Adapted from Figure 3 of the paper.</figcaption>
</figure>

With distinct frequencies, neurons overlap far less and the network reconstructs signals more accurately.

## Images: about 6 dB better on Kodak

On the Kodak set, FM-FINER averages 36.06 dB against 29.98 dB for FINER, the strongest baseline. Training takes as long as it does for the original networks.

{% include paper/compare.html prefix="fm-siren/kodim05-" subject="Motorcycles" w="800" h="640" left="FINER|finer|26.98 dB" right="FM-FINER|fm-finer|33.44 dB" options="SIREN|siren|19.20 dB;WIRE|wire|24.23 dB;PE|pe|24.98 dB;FINER|finer|26.98 dB;TUNER|tuner|28.31 dB;Ground truth|gt|" %}

<p class="paper-note">Close-up of kodim05 from the Kodak set, fitted with two-layer networks. PSNR is for the whole image.</p>

## Audio: over six times less error

Averaged over clips from the Spoken English Wikipedia dataset, FM-FINER reaches a mean squared error of 0.040 × 10<sup>−3</sup>, against 0.263 × 10<sup>−3</sup> for FINER, the strongest baseline.

<div class="shots" style="--cols: 3">
{% include paper/shot.html img="fm-siren/audio-gt.webp" method="Ground truth" alt="Waveform of the original one-second clip" w="717" h="659" %}
{% include paper/shot.html img="fm-siren/audio-siren.webp" method="SIREN" score="MSE 0.00099" alt="Waveform fit with large errors in the loud parts" w="717" h="659" %}
{% include paper/shot.html img="fm-siren/audio-finer.webp" method="FINER" score="MSE 0.00019" alt="Waveform fit with visible errors in the loud parts" w="717" h="659" %}
{% include paper/shot.html img="fm-siren/audio-spder.webp" method="SPDER" score="MSE 0.00089" alt="Waveform fit with large errors in the loud parts" w="717" h="659" %}
{% include paper/shot.html img="fm-siren/audio-fm-siren.webp" method="FM-SIREN" score="MSE 0.00003" alt="Waveform fit with an almost flat error line" w="717" h="659" %}
{% include paper/shot.html img="fm-siren/audio-fm-finer.webp" method="FM-FINER" score="MSE 0.00001" alt="Waveform fit with an almost flat error line" w="717" h="659" %}
</div>

<p class="paper-note">One second of the “1995 Pacific Grand Prix” clip. Red is the original, blue the reconstruction and black the error.</p>

<div class="shots clips">
<figure class="shot">
<audio controls preload="none" src="{{ '/assets/audio/fm-siren/gt.mp3' | relative_url }}" aria-label="Ground truth"></audio>
<figcaption><span class="method gt">Ground truth</span></figcaption>
</figure>
<figure class="shot">
<audio controls preload="none" src="{{ '/assets/audio/fm-siren/fm-siren.mp3' | relative_url }}" aria-label="FM-SIREN"></audio>
<figcaption><span class="method fm-siren">FM-SIREN <span class="ours">(our work)</span></span></figcaption>
</figure>
<figure class="shot">
<audio controls preload="none" src="{{ '/assets/audio/fm-siren/fm-finer.mp3' | relative_url }}" aria-label="FM-FINER"></audio>
<figcaption><span class="method fm-finer">FM-FINER <span class="ours">(our work)</span></span></figcaption>
</figure>
</div>

<p class="paper-note">Ten seconds of the same clip, sampled at 4 kHz and played at matched volume.</p>

## 3D shapes: finer surface detail

On four shapes from the Stanford 3D Scanning Repository, FM-FINER lowers the Chamfer distance (CD), a measure of surface error, by 27.68% to 55.15% against the strongest baseline.

{% include paper/compare.html prefix="fm-siren/armadillo-" subject="Armadillo statue" mesh="fm-siren/armadillo-" w="578" h="565" width="36rem" left="FINER|finer|CD 0.5489" right="FM-FINER|fm-finer|CD 0.1410" options="SIREN|siren|CD 1.0178;FINER|finer|CD 0.5489;WIRE|wire|CD 0.3144;Ground truth|gt|" %}

## Video: 2.9 to 7.1 dB better

Both methods beat every baseline on all four test videos. FINER is the strongest baseline on each.

{% include paper/compare.html prefix="fm-siren/cat-" subject="Close-up of a grey cat" w="800" h="640" left="FINER|finer|33.06 dB" right="FM-FINER|fm-finer|37.68 dB" options="SIREN|siren|31.32 dB;FINER|finer|33.06 dB;MIRE|mire|29.13 dB;Ground truth|gt|" %}

<p class="paper-note">Close-up of one frame of the cat video from the <a href="https://arxiv.org/abs/2006.09661">SIREN paper</a>. Look at the fur. PSNR is for the whole frame.</p>

## Related work

- [SIREN](https://arxiv.org/abs/2006.09661) introduced sine activations for implicit neural representations. FM-SIREN builds on it.
- [FINER](https://arxiv.org/abs/2312.02434) lets the frequency of each activation vary with its input. FM-FINER builds on it.
- [WIRE](https://arxiv.org/abs/2301.05187) uses wavelet activations, and is the strongest baseline on 3D shapes.
- [Fourier Features](https://arxiv.org/abs/2006.10739) is the positional encoding (PE) baseline.

## BibTeX

<div class="paper-bibtex" markdown="0">
<button type="button">Copy BibTeX</button>
<pre>@article{alsakabi2026fmsiren,
  title   = {FM-SIREN \&amp; FM-FINER: Implicit Neural Representation Using Nyquist-based Orthogonality},
  author  = {Alsakabi, Mohammed and Mobeirek, Wael and Dolan, John M. and Tonguz, Ozan K.},
  journal = {Transactions on Machine Learning Research},
  year    = {2026},
  url     = {https://arxiv.org/abs/2509.23438}
}</pre>
</div>
