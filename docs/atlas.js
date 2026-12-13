(() => {
  const root = document.getElementById('atlas');
  if (!root) return;
  const hasProbe = root.hasAttribute("data-probe");
  const example = 'NGC3198';
  const signedSquare = v => v * Math.abs(v);
  const predictedSpeed = (row, ratio) => Math.sqrt(Math.max(0,
    signedSquare(row[3]) + ratio * signedSquare(row[4]) + 1.4 * ratio * signedSquare(row[5])));
  root.innerHTML = `
    <div class="atlas-workspace">
      <div id="atlasResults" hidden>
        <div class="atlas-chart-heading">
          <div><span class="edition-label">Rotation curve</span><h2 id="atlasObject"></h2></div>
          <div class="atlas-key"><span>Observed ± error</span><span>Baryons-only model</span></div>
        </div>
        <canvas id="atlasPlot" class="plot" role="img" aria-label="Galaxy rotation curve" aria-describedby="atlasNumbers"></canvas>
        <p class="atlas-source">SPARC observations · <span id="atlasCount"></span></p>
        ${hasProbe ? `<label class="atlas-probe"><span>Sample point</span><input id="atlasProbe" type="range" min="0" max="0" value="0" aria-describedby="atlasRadius"><output id="atlasProbeValue" for="atlasProbe"></output></label>` : ''}
      </div>
      <div class="atlas-console">
        <div class="atlas-controls">
          <div class="atlas-tuning">
          <label class="atlas-slider">
            <span>Stellar mass-to-light ratio <output id="atlasMLValue" for="atlasML">0.50</output></span>
            <input id="atlasML" type="range" min=".3" max=".8" step=".05" value=".5" disabled>
            <span class="atlas-scale" aria-hidden="true"><span>0.30</span><span>0.80</span></span>
          </label>
          <p class="atlas-hint">Slide to change how much stellar mass the model assumes for the same light.</p>
          </div>
          <div class="atlas-catalog">
          <label>Galaxy<select id="atlasSelect" disabled></select></label>
          <label>Search catalog<input id="atlasSearch" type="search" placeholder="e.g. NGC2403" disabled></label>
          <button type="button" class="atlas-reset" id="atlasReset" disabled>Reset to NGC 3198</button>
          <p id="atlasStatus" role="status">Loading observational catalog…</p>
          </div>
        </div>
      </div>
      <div class="atlas-readout" id="atlasReadout" hidden>
        <div class="atlas-result-intro"><span class="edition-label" id="atlasPointLabel">Outermost point</span><span id="atlasRadius"></span></div>
        <div class="atlas-values" aria-hidden="true">
          <div><span>Observed</span><strong id="atlasObserved"></strong></div>
          <div><span>Model</span><strong id="atlasModel"></strong></div>
        </div>
        <p id="atlasNumbers" class="atlas-sr"></p>
        <p id="atlasGap"></p>
        <a class="atlas-download" id="atlasDownload" href="#">Download CSV <span aria-hidden="true">↓</span></a>
      </div>
    </div>
    <details class="atlas-trial">
      <summary>What does this comparison tell us?</summary>
      <p>The baseline adds the Newtonian contributions of gas, the stellar disk and the bulge in squared speed, keeping the signs of the tabulated contributions. The bulge ratio is fixed at 1.4× the disk ratio. A negative squared prediction is clipped to zero.</p>
      <p>The error bars describe the measured velocities, not uncertainty in the model. A mismatch at one radius does not establish the cause or prove dark matter. This is not a halo fit, a significance test or a claim about all galaxies.</p>
    </details>
    <p class="muted">Source: <a href="https://astroweb.cwru.edu/SPARC/">SPARC</a> ·
      <a href="https://doi.org/10.3847/0004-6256/152/6/157">Lelli, McGaugh &amp; Schombert (2016)</a> ·
      <a href="https://zenodo.org/records/16284118/files/Rotmod_LTG.zip?download=1">Original archive</a></p>`;

  const q = id => document.getElementById(id);
  const sel = q('atlasSelect'), search = q('atlasSearch'), ml = q('atlasML');
  const status = q('atlasStatus'), canvas = q('atlasPlot'), results = q('atlasResults');
  const reset = q('atlasReset'), download = q('atlasDownload');
  let galaxies = {}, csvUrl, activeGalaxy = '', sampleIndex = -1;
  const format = value => Number(value).toLocaleString('en-US', {maximumFractionDigits: 2});

  function draw(rows, ratio) {
    const c = canvas.getContext('2d');
    if (!c) return;
    const [w, h] = size(canvas, c);
    if (w < 100 || !h) return;
    const L = 43, R = w - 20, T = 26, B = h - 43;
    const xmax = rows.at(-1)[0];
    const ymax = Math.ceil(Math.max(10, ...rows.map(row =>
      Math.max(row[1] + row[2], predictedSpeed(row, ratio)))) / 25) * 25;
    const X = r => L + (R - L) * r / xmax;
    const Y = v => B - (B - T) * v / ymax;
    c.clearRect(0, 0, w, h);
    c.font = '12px system-ui';
    c.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = Y(ymax * i / 4);
      c.strokeStyle = '#28302e';
      c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke();
      c.fillStyle = '#a5aca7';
      c.fillText((ymax * i / 4).toFixed(0), 5, y + 4);
      c.textAlign = 'center';
      c.fillText((xmax * i / 4).toFixed(1), X(xmax * i / 4), B + 18);
      c.textAlign = 'start';
    }
    c.fillText('Radius (kpc)', w / 2 - 35, h - 6);
    c.fillText('km/s', 5, 16);
    if (hasProbe && rows[sampleIndex]) {
      const x = X(rows[sampleIndex][0]);
      c.strokeStyle = '#d2d8cf';
      c.setLineDash([3, 5]);
      c.beginPath(); c.moveTo(x, T); c.lineTo(x, B); c.stroke();
      c.setLineDash([]);
    }
    c.strokeStyle = '#edbd7d';
    c.lineWidth = 2;
    c.beginPath();
    rows.forEach((row, i) => {
      const x = X(row[0]), y = Y(predictedSpeed(row, ratio));
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    });
    c.stroke();
    c.strokeStyle = '#a9ddc4';
    c.fillStyle = '#a9ddc4';
    c.lineWidth = 1;
    rows.forEach(row => {
      const x = X(row[0]);
      c.beginPath();
      c.moveTo(x, Y(Math.max(0, row[1] - row[2])));
      c.lineTo(x, Y(row[1] + row[2]));
      c.stroke();
      c.beginPath(); c.arc(x, Y(row[1]), 3.1, 0, Math.PI * 2); c.fill();
    });
    if (hasProbe && rows[sampleIndex]) {
      const row = rows[sampleIndex];
      c.strokeStyle = '#f1efe1';
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(X(row[0]), Y(row[1]), 6.5, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(X(row[0]), Y(predictedSpeed(row, ratio)), 5, 0, Math.PI * 2); c.stroke();
    }
  }

  function render() {
    const rows = galaxies[sel.value];
    if (!rows) return;
    const ratio = Number(ml.value);
    q('atlasMLValue').value = ratio.toFixed(2);
    results.hidden = q('atlasReadout').hidden = false;
    status.classList.add('atlas-sr');
    q('atlasObject').textContent = sel.value.replace(/^([A-Za-z]+)(?=\d)/, '$1 ');
    q('atlasCount').textContent = `${rows.length} points`;
    status.textContent = `${sel.value} · ${rows.length} observations`;
    if (activeGalaxy !== sel.value || !rows[sampleIndex]) sampleIndex = rows.length - 1;
    activeGalaxy = sel.value;
    const last = rows[sampleIndex];
    if (hasProbe) {
      const probe = q('atlasProbe');
      probe.max = rows.length - 1;
      probe.value = sampleIndex;
      probe.setAttribute('aria-valuetext', `${format(last[0])} kiloparsecs`);
      q('atlasProbeValue').value = `${format(last[0])} kpc`;
    }
    q('atlasPointLabel').textContent = sampleIndex === rows.length - 1 ? 'Outermost point' : 'Selected point';
    const model = predictedSpeed(last, ratio);
    const gap = last[1] - model;
    q('atlasRadius').textContent = `${format(last[0])} kpc from center`;
    q('atlasObserved').textContent = `${format(last[1])} ± ${format(last[2])} km/s`;
    q('atlasModel').textContent = `${format(model)} km/s`;
    q('atlasGap').textContent = Math.abs(gap) < .005 ? 'Same speed to 2 decimal places' :
      `${format(Math.abs(gap))} km/s ${gap > 0 ? 'faster' : 'slower'} than the model`;
    q('atlasNumbers').textContent = `Observed: ${format(last[1])} ± ${format(last[2])} km/s. Baryons-only prediction: ${format(model)} km/s.`;
    draw(rows, ratio);
  }

  function filter(preferred = sel.value) {
    const query = search.value.trim().toLowerCase().replace(/\s+/g, '');
    const names = Object.keys(galaxies).filter(n => n.toLowerCase().includes(query)).sort();
    sel.replaceChildren(...names.map(n => new Option(n, n)));
    sel.disabled = ml.disabled = !names.length;
    if (names.includes(preferred)) sel.value = preferred;
    if (names.length) render();
    else {
      results.hidden = q('atlasReadout').hidden = true;
      status.classList.remove('atlas-sr');
      status.textContent = 'No matching galaxies';
    }
  }

  search.addEventListener('input', () => filter());
  sel.addEventListener('change', render);
  ml.addEventListener('input', render);
  reset.addEventListener('click', () => {
    search.value = ''; ml.value = '.5'; sampleIndex = -1; filter(example);
  });
  if (hasProbe) {
    q('atlasProbe').addEventListener('input', event => {
      sampleIndex = Number(event.target.value);
      render();
    });
    canvas.addEventListener('click', event => {
      const rows = galaxies[sel.value];
      if (!rows?.length) return;
      const box = canvas.getBoundingClientRect();
      const radius = Math.max(0, Math.min(1, (event.clientX - box.left - 43) / Math.max(1, box.width - 63))) * rows.at(-1)[0];
      sampleIndex = rows.reduce((best, row, i) =>
        Math.abs(row[0] - radius) < Math.abs(rows[best][0] - radius) ? i : best, 0);
      render();
    });
  }
  window.addEventListener('resize', () => {
    if (!results.hidden) draw(galaxies[sel.value], Number(ml.value));
  });
  download.addEventListener('click', event => {
    const rows = galaxies[sel.value], ratio = Number(ml.value);
    if (!rows) { event.preventDefault(); return; }
    if (csvUrl) URL.revokeObjectURL(csvUrl);
    const columns = 'radius_kpc,observed_km_s,observed_error_km_s,gas_km_s,disk_km_s,bulge_km_s,disk_ml,bulge_ml,baryons_predicted_km_s';
    const csv = [columns, ...rows.map(row => [
      ...row, ratio.toFixed(2), (1.4 * ratio).toFixed(2), predictedSpeed(row, ratio).toFixed(4)
    ].join(','))].join('\r\n') + '\r\n';
    csvUrl = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
    download.href = csvUrl;
    download.download = `SPARC-${sel.value}.csv`;
  });
  fetch('sparc-data.json').then(response => {
    if (!response.ok) throw Error('Cannot load catalog');
    return response.json();
  }).then(data => {
    galaxies = Object.fromEntries(Object.entries(data).flatMap(([name, rows]) => {
      const valid = Array.isArray(rows) ? rows
        .filter(row => Array.isArray(row) && row.length === 6 && row.every(Number.isFinite)
          && row[0] > 0 && row[1] >= 0 && row[2] >= 0)
        .sort((a, b) => a[0] - b[0]) : [];
      return valid.length ? [[name, valid]] : [];
    }));
    if (!Object.keys(galaxies).length) throw Error('Empty catalog');
    search.disabled = reset.disabled = false;
    const params = new URLSearchParams(location.search);
    const requested = params.get('galaxy');
    filter(Object.hasOwn(galaxies, requested) ? requested : example);
    const selectedRadius = Number(params.get('radius'));
    if (hasProbe && params.has('radius') && Number.isFinite(selectedRadius)) {
      const rows = galaxies[sel.value];
      const exact = rows?.findIndex(row => row[0] === selectedRadius) ?? -1;
      if (exact >= 0) { sampleIndex = exact; render(); }
    }
  }).catch(() => {
    status.textContent = 'Could not load the catalog. Reload to try again, or open the original archive below.';
  });
})();
