// Simulation of the Fabry-Perot rings for the hydrogen H-alpha line.

// Constants
const HC = 1239.84198;                  // eV nm
const RYDBERG = 13.605693;              // eV
const ALPHA_ACCEPTED = 1 / 137.035999;
const WAVELENGTH = 656.279;             // nm, H-alpha
const FOCAL_LENGTH = 200;               // mm, lens in front of the camera
const MAX_RADIUS = 8;                   // mm, size of the camera sensor (half width)

// The real splitting (in pm) that the "experiment" is built on.
// Delta E = alpha^2 * Ry / 16 for n = 2, then converted to a wavelength.
const TRUE_SPLITTING = 1000 * WAVELENGTH * WAVELENGTH * (ALPHA_ACCEPTED * ALPHA_ACCEPTED * RYDBERG / 16) / HC;

// Page elements
const lampButton = document.getElementById('lamp-button');
const filterSelect = document.getElementById('filter-select');
const tempSelect = document.getElementById('temp-select');
const gapSelect = document.getElementById('gap-select');
const messageBox = document.getElementById('message');
const ringsCanvas = document.getElementById('rings');
const graphCanvas = document.getElementById('graph');

let lampOn = false;
let readings = [];


// Describes one spectral line as seen through the etalon.
// split is the fine structure splitting in pm (0 for no splitting).
function makeLine(wavelength, color, brightness, split) {
  const gap = Number(gapSelect.value);          // mm
  const temperature = Number(tempSelect.value); // K

  // free spectral range in pm
  const fsr = (wavelength * wavelength) / (2 * gap * 1e6) * 1000;

  // Doppler width and instrument width (finesse 25) add in quadrature
  const dopplerWidth = 0.4699 * (wavelength / 656.28) * Math.sqrt(temperature / 1.008);
  const instrumentWidth = fsr / 25;
  const width = Math.sqrt(dopplerWidth * dopplerWidth + instrumentWidth * instrumentWidth);

  // position of each component inside one ring order (0 to 1)
  const components = [{ position: 0.15, weight: 1 }];
  if (split > 0) {
    components.push({ position: 0.15 + split / fsr, weight: 0.5 });
  }

  return {
    color: color,
    brightness: brightness,
    fsr: fsr,
    width: width,
    sigma: width / fsr / 2.355,
    // distance between neighbouring rings in r^2 (mm^2)
    spacing: FOCAL_LENGTH * FOCAL_LENGTH * wavelength * 1e-6 / gap,
    components: components
  };
}

// Lines that reach the camera. Without the filter, two other Balmer lines come through too.
function getLines() {
  const lines = [makeLine(WAVELENGTH, [255, 70, 50], 1, TRUE_SPLITTING)];

  if (filterSelect.value === 'none') {
    lines.push(makeLine(486.133, [60, 200, 255], 0.8, 0));
    lines.push(makeLine(434.047, [150, 90, 255], 0.6, 0));
  }
  return lines;
}

// Brightness of one line at a given r^2.
function intensity(line, r2) {
  const phase = (r2 / line.spacing) % 1;
  let total = 0;

  line.components.forEach(function (c) {
    let diff = phase - c.position;
    diff = diff - Math.round(diff);   // wrap around to the nearest ring
    total += c.weight * Math.exp(-(diff * diff) / (2 * line.sigma * line.sigma));
  });

  return total * line.brightness;
}


function drawRings(lines) {
  const ctx = ringsCanvas.getContext('2d');
  const size = ringsCanvas.width;
  const image = ctx.createImageData(size, size);
  const pixels = image.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size * 2 - 1;
      const dy = (y + 0.5) / size * 2 - 1;
      const radius = MAX_RADIUS * Math.sqrt(dx * dx + dy * dy);
      let red = 0, green = 0, blue = 0;

      if (lampOn && radius < MAX_RADIUS) {
        lines.forEach(function (line) {
          const value = intensity(line, radius * radius);
          red += value * line.color[0];
          green += value * line.color[1];
          blue += value * line.color[2];
        });
      }

      const i = (y * size + x) * 4;
      pixels[i] = Math.min(255, red);
      pixels[i + 1] = Math.min(255, green);
      pixels[i + 2] = Math.min(255, blue);
      pixels[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}


function drawGraph(lines) {
  const ctx = graphCanvas.getContext('2d');
  const width = graphCanvas.width;
  const height = graphCanvas.height;
  const left = 44, right = width - 14, top = 14, bottom = height - 34;
  const maxR2 = MAX_RADIUS * MAX_RADIUS;

  // convert r^2 to an x position on the canvas
  function toX(r2) {
    return left + (r2 / maxR2) * (right - left);
  }

  // background and axes
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#889';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();

  ctx.fillStyle = '#556';
  ctx.font = '12px Raleway, sans-serif';
  ctx.textAlign = 'center';
  for (let r2 = 0; r2 <= maxR2; r2 += 16) {
    ctx.fillText(r2, toX(r2), bottom + 16);
  }
  ctx.fillText('r² (mm²)', (left + right) / 2, height - 4);
  ctx.save();
  ctx.translate(12, (top + bottom) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Intensity', 0, 0);
  ctx.restore();

  if (!lampOn) return;

  // intensity curve
  ctx.strokeStyle = '#d33';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let px = 0; px <= right - left; px++) {
    const r2 = (px / (right - left)) * maxR2;
    let total = 0;
    lines.forEach(function (line) {
      total += intensity(line, r2);
    });
    total = Math.min(total, 1.4) / 1.4;

    const y = bottom - total * (bottom - top - 10);
    if (px === 0) {
      ctx.moveTo(left + px, y);
    } else {
      ctx.lineTo(left + px, y);
    }
  }
  ctx.stroke();

  // mark delta and Delta on the first ring (only when the H-alpha line is isolated)
  if (filterSelect.value === 'halpha') {
    const line = lines[0];
    const firstPeak = 1.15 * line.spacing;
    const shifted = firstPeak + (TRUE_SPLITTING / line.fsr) * line.spacing;
    const nextPeak = 2.15 * line.spacing;

    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#36c';
    [firstPeak, shifted, nextPeak].forEach(function (r2) {
      ctx.beginPath();
      ctx.moveTo(toX(r2), top + 16);
      ctx.lineTo(toX(r2), bottom);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.fillStyle = '#36c';
    ctx.font = '600 14px Raleway, sans-serif';
    ctx.fillText('δ', (toX(firstPeak) + toX(shifted)) / 2, top + 10);
    ctx.fillText('Δ', (toX(firstPeak) + toX(nextPeak)) / 2, top + 28);
    ctx.beginPath();
    ctx.moveTo(toX(firstPeak), top + 32);
    ctx.lineTo(toX(nextPeak), top + 32);
    ctx.stroke();
  }
}

function drawSimulation() {
  const lines = getLines();
  drawRings(lines);
  drawGraph(lines);
}


// Random number with a normal distribution (mean 0, spread 1)
function randomNormal() {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function takeReading() {
  if (!lampOn) {
    messageBox.textContent = 'Switch the lamp on first.';
    return;
  }
  if (filterSelect.value !== 'halpha') {
    messageBox.textContent = 'Select the Hα filter to isolate the line.';
    return;
  }
  if (readings.length >= 15) {
    messageBox.textContent = 'Maximum of 15 readings reached. Press Reset.';
    return;
  }
  messageBox.textContent = '';

  const line = getLines()[0];

  // Camera noise: wider lines are harder to measure, so the noise grows with the line width.
  const noise = 0.12 * line.width / line.fsr + 0.004;

  const spacing = line.spacing * (1 + 0.004 * randomNormal());
  const shift = (TRUE_SPLITTING / line.fsr + noise * randomNormal()) * spacing;
  const ratio = shift / spacing;

  readings.push({
    spacing: spacing,
    shift: shift,
    ratio: ratio,
    splitting: ratio * line.fsr     // delta lambda in pm
  });
  showTable();
}

function showTable() {
  const body = document.querySelector('#readings-table tbody');
  let html = '';

  readings.forEach(function (r, i) {
    html += '<tr>' +
      '<td>' + (i + 1) + '</td>' +
      '<td>' + r.spacing.toFixed(3) + '</td>' +
      '<td>' + r.shift.toFixed(3) + '</td>' +
      '<td>' + r.ratio.toFixed(3) + '</td>' +
      '<td>' + r.splitting.toFixed(2) + '</td>' +
      '</tr>';
  });

  body.innerHTML = html;
  document.getElementById('results').innerHTML = '';
}

function resultBox(label, value, isMain) {
  return '<div class="result-box' + (isMain ? ' main' : '') + '">' +
    '<span>' + label + '</span><b>' + value + '</b></div>';
}

function calculateAlpha() {
  const results = document.getElementById('results');
  const n = readings.length;

  if (n < 2) {
    results.innerHTML = '<p class="message">Take at least 2 readings first.</p>';
    return;
  }

  // mean and standard error of the mean for delta lambda
  let sum = 0;
  readings.forEach(function (r) { sum += r.splitting; });
  const mean = sum / n;

  let squares = 0;
  readings.forEach(function (r) { squares += (r.splitting - mean) * (r.splitting - mean); });
  const error = Math.sqrt(squares / (n - 1) / n);

  // delta E = h c delta lambda / lambda^2 (pm converted to nm), then alpha = 4 sqrt(delta E / Ry)
  const deltaE = HC * (mean / 1000) / (WAVELENGTH * WAVELENGTH);
  const alpha = 4 * Math.sqrt(deltaE / RYDBERG);
  const inverseError = (1 / alpha) * 0.5 * error / mean;
  const difference = (alpha - ALPHA_ACCEPTED) / ALPHA_ACCEPTED * 100;

  results.innerHTML =
    resultBox('Mean Δλ', mean.toFixed(2) + ' ± ' + error.toFixed(2) + ' pm', false) +
    resultBox('ΔE', (deltaE * 1e5).toFixed(3) + ' × 10⁻⁵ eV', false) +
    resultBox('α', (alpha * 1e3).toFixed(4) + ' × 10⁻³', false) +
    resultBox('1/α', (1 / alpha).toFixed(1) + ' ± ' + inverseError.toFixed(1), true) +
    resultBox('Difference from 1/137.036', (difference >= 0 ? '+' : '') + difference.toFixed(2) + ' %', false);
}


// Event listeners
lampButton.addEventListener('click', function () {
  lampOn = !lampOn;
  lampButton.textContent = 'Lamp ' + (lampOn ? 'ON' : 'OFF');
  drawSimulation();
});

// Changing a setting makes the old readings invalid, so clear them.
[filterSelect, tempSelect, gapSelect].forEach(function (select) {
  select.addEventListener('change', function () {
    readings = [];
    showTable();
    drawSimulation();
  });
});

document.getElementById('take-button').addEventListener('click', takeReading);
document.getElementById('calc-button').addEventListener('click', calculateAlpha);
document.getElementById('reset-button').addEventListener('click', function () {
  readings = [];
  messageBox.textContent = '';
  showTable();
});
