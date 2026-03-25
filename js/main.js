let freq = 'anual';
let view = 'acum';
let chart;
let isDark = true;
let legendItems = [];

const DARK = {
  gridColor: 'rgba(255,255,255,0.06)',
  tickColor: '#555d76',
  tooltipBg: '#1e222d',
  tooltipBorder: 'rgba(255,255,255,0.1)',
  tooltipText: '#f0f2f7',
};
const LIGHT = {
  gridColor: 'rgba(0,0,0,0.06)',
  tickColor: '#9ca3af',
  tooltipBg: '#ffffff',
  tooltipBorder: 'rgba(0,0,0,0.1)',
  tooltipText: '#111827',
};

function toggleTheme() {
  isDark = !isDark;
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.getElementById('themeIcon').textContent = isDark ? '🌙' : '☀️';
  document.getElementById('themeLabel').textContent = isDark ? 'Modo claro' : 'Modo oscuro';
  update();
}


function setView(v) {
  view = v;
  ['acum','anual','comp'].forEach(id => {
    document.getElementById('tab-' + id).classList.toggle('active', id === v);
  });
  update();
}

function fmt(v) {
  return 'S/ ' + Math.round(v).toLocaleString('es-PE');
}

function fmtK(v) {
  if (Math.abs(v) >= 1e6) return 'S/ ' + (v/1e6).toFixed(2) + 'M';
  if (Math.abs(v) >= 1e3) return 'S/ ' + Math.round(v/1e3) + 'k';
  return 'S/ ' + Math.round(v);
}

function calcData(P, r, years, contrib, n) {
  const labels = [], totals = [], invested = [], interests = [], simple = [], annualGrowth = [];
  for (let y = 0; y <= years; y++) {
    let total;
    if (n === 365) {
      const days = y * 365;
      const dailyRate = r / 365;
      total = P * Math.pow(1 + dailyRate, days);
      if (contrib > 0) {
        const monthlyRate = r / 12;
        const months = y * 12;
        total = P * Math.pow(1 + dailyRate, days) +
          contrib * (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
      }
    } else if (n === 12) {
      const monthly = r / 12;
      const months = y * 12;
      total = P * Math.pow(1 + monthly, months);
      if (contrib > 0) {
        total += contrib * (Math.pow(1 + monthly, months) - 1) / monthly;
      }
    } else {
      total = P * Math.pow(1 + r, y);
      if (contrib > 0 && y > 0) {
        total += contrib * 12 * ((Math.pow(1 + r, y) - 1) / r);
      }
    }
    const inv = P + contrib * 12 * y;
    labels.push(y === 0 ? 'Inicio' : 'Año ' + y);
    totals.push(Math.round(total));
    invested.push(Math.round(inv));
    interests.push(Math.round(total - inv));
    simple.push(Math.round(P + P * r * y + contrib * 12 * y));
    annualGrowth.push(y > 0 ? Math.round(totals[y] - (totals[y-1] || P)) : 0);
  }
  return { labels, totals, invested, interests, simple, annualGrowth };
}

function update() {
  const P = +document.getElementById('sl-p').value;
  const rate = +document.getElementById('sl-r').value / 100;
  const years = +document.getElementById('sl-y').value;
  const contrib = +document.getElementById('sl-c').value;
  const n = freq === 'anual' ? 1 : freq === 'mensual' ? 12 : 365;

  document.getElementById('lbl-p').textContent = fmt(P);
  document.getElementById('lbl-r').textContent = (+document.getElementById('sl-r').value).toFixed(1) + '%';
  document.getElementById('lbl-y').textContent = years + (years === 1 ? ' año' : ' años');
  document.getElementById('lbl-c').textContent = fmt(contrib);

  const d = calcData(P, rate, years, contrib, n);
  const final = d.totals[years];
  const inv = d.invested[years];
  const inter = d.interests[years];
  const mult = (final / inv).toFixed(2);
  const pct = Math.round((inter / final) * 100);

  document.getElementById('s-final').textContent = fmt(final);
  document.getElementById('s-sub-final').textContent = `en ${years} año${years>1?'s':''}`;
  document.getElementById('s-interest').textContent = '+' + fmt(inter);
  document.getElementById('s-sub-interest').textContent = `${pct}% del monto final es ganancia`;
  document.getElementById('s-mult').textContent = mult + 'x';

  // Progress bar
  const interestPct = Math.round((inter / final) * 100);
  const investedPct = 100 - interestPct;

  document.getElementById('dec-invested').textContent = fmt(inv);
  document.getElementById('dec-invested-pct').textContent = `${investedPct}%`;
  document.getElementById('dec-interest').textContent = fmt(inter);
  document.getElementById('dec-interest-pct').textContent = `${interestPct}%`;

  // Formula display
  const freqStr = n === 1 ? '' : `/${n}`;
  const nStr = n === 1 ? '' : `^(${n}×t)`;
  if (n === 1) {
    document.getElementById('formula-display').textContent = `A = ${fmt(P)} × (1 + ${(rate*100).toFixed(1)}%)^${years}`;
  } else {
    document.getElementById('formula-display').textContent = `A = P × (1 + r/${n})^(${n}×t)`;
  }

  renderChart(d, isDark ? DARK : LIGHT);
}

function renderChart(d, theme) {
  let datasets;
  const accent   = isDark ? '#00d68f' : '#009e6a';
  const accentBg = isDark ? 'rgba(0,214,143,0.10)' : 'rgba(0,158,106,0.08)';
  const blue     = isDark ? '#4a9eff' : '#2563eb';
  const blueBg   = isDark ? 'rgba(74,158,255,0.08)' : 'rgba(37,99,235,0.07)';
  const coral    = isDark ? '#ff6b6b' : '#dc2626';
  const coralBg  = isDark ? 'rgba(255,107,107,0.08)' : 'rgba(220,38,38,0.07)';
  const soft     = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)';

  if (view === 'acum') {
    datasets = [
      { label: 'Monto final', data: d.totals,
        borderColor: accent, backgroundColor: accentBg,
        fill: true, tension: 0.35, pointRadius: 0, borderWidth: 2.5 },
      { label: 'Ganancia acumulada', data: d.interests,
        borderColor: blue, backgroundColor: blueBg,
        fill: true, tension: 0.35, pointRadius: 0, borderWidth: 1.5, borderDash: [0] },
      { label: 'Dinero aportado', data: d.invested,
        borderColor: soft, backgroundColor: 'transparent',
        fill: false, tension: 0, pointRadius: 0, borderWidth: 1.5, borderDash: [5,4] },
    ];
    legendItems = [
      { color: accent, label: 'Monto final' },
      { color: blue,   label: 'Ganancia acumulada' },
      { color: soft,   label: 'Dinero aportado' },
    ];
  } else if (view === 'anual') {
    const max = Math.max(...d.annualGrowth);
    datasets = [{
      label: 'Ganancia anual',
      data: d.annualGrowth,
      backgroundColor: d.annualGrowth.map((v, i) => {
        const t = i / d.annualGrowth.length;
        return isDark
          ? `rgba(0,${Math.round(150 + 64*t)},${Math.round(100 + 43*t)},${0.5 + 0.5*t})`
          : `rgba(0,${Math.round(100 + 58*t)},${Math.round(80 + 26*t)},${0.5 + 0.5*t})`;
      }),
      borderColor: accent,
      borderWidth: 1,
      borderRadius: 4,
    }];
    legendItems = [{ color: accent, label: 'Ganancia generada cada año (crece exponencialmente)' }];
  } else {
    datasets = [
      { label: 'Con interés compuesto', data: d.totals,
        borderColor: accent, backgroundColor: accentBg,
        fill: true, tension: 0.35, pointRadius: 0, borderWidth: 2.5 },
      { label: 'Con interés simple', data: d.simple,
        borderColor: coral, backgroundColor: coralBg,
        fill: true, tension: 0, pointRadius: 0, borderWidth: 1.5, borderDash: [6,4] },
    ];
    legendItems = [
      { color: accent, label: 'Con interés compuesto' },
      { color: coral,  label: 'Con interés simple' },
    ];
  }

  document.getElementById('legend').innerHTML = legendItems.map(l =>
    `<div class="legend-item"><div class="legend-dot" style="background:${l.color}"></div><span>${l.label}</span></div>`
  ).join('');

  const type = view === 'anual' ? 'bar' : 'line';

  if (chart) { chart.destroy(); }

  chart = new Chart(document.getElementById('chart'), {
    type,
    data: { labels: d.labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: ctx => '  ' + ctx.dataset.label + ': ' + fmt(ctx.parsed.y)
          }
        }
      },
      onHover: (e, els) => {
        if (els.length) {
          const i = els[0].index;
          const lbl = d.labels[i];
          const tot = view === 'anual' ? d.annualGrowth[i] : d.totals[i];
          document.getElementById('hover-info').textContent =
            `${lbl}: ${fmt(tot)}` + (view === 'acum' ? ` · ${fmt(d.interests[i])} en intereses` : '');
        }
      },
      scales: {
        x: {
          ticks: { maxTicksLimit: 10, font: { size: 11, family: 'DM Mono' }, color: theme.tickColor },
          grid: { display: false },
          border: { display: false }
        },
        y: {
          ticks: { callback: v => fmtK(v), font: { size: 11, family: 'DM Mono' }, color: theme.tickColor, maxTicksLimit: 6 },
          grid: { color: theme.gridColor, drawBorder: false },
          border: { display: false }
        }
      }
    }
  });
}

function copyResults() {
    const final = document.getElementById('s-final').textContent;
    const interest = document.getElementById('s-interest').textContent;
    const mult = document.getElementById('s-mult').textContent;

    const text = `Monto final: ${final}\nGanancia total: ${interest}\nCuánto se multiplicó: ${mult}`;

    navigator.clipboard.writeText(text).then(() => {
        alert('Resultados copiados al portapapeles');
    });
}

function downloadChart() {
    const chartCanvas = document.getElementById('chart');
    const legendHeight = (legendItems.length * 20) + 30;
    const newCanvas = document.createElement('canvas');
    const ctx = newCanvas.getContext('2d');

    newCanvas.width = chartCanvas.width;
    newCanvas.height = chartCanvas.height + legendHeight;

    ctx.fillStyle = isDark ? '#161920' : '#ffffff';
    ctx.fillRect(0, 0, newCanvas.width, newCanvas.height);
    ctx.drawImage(chartCanvas, 0, 0);

    const legendY = chartCanvas.height + 20;
    ctx.font = "13px 'Outfit', sans-serif";
    ctx.fillStyle = isDark ? '#f0f2f7' : '#111827';
    let xPos = 30;

    legendItems.forEach(item => {
        ctx.fillStyle = item.color;
        ctx.fillRect(xPos, legendY, 12, 12);
        ctx.fillStyle = isDark ? '#f0f2f7' : '#111827';
        ctx.fillText(item.label, xPos + 20, legendY + 10);
        xPos += ctx.measureText(item.label).width + 50;
    });

    const a = document.createElement('a');
    a.href = newCanvas.toDataURL('image/png');
    a.download = 'grafico_interes_compuesto.png';
    a.click();
}

// Init
update();
