// Register the Chart.js pieces we use, once.
import {
  Chart, ArcElement, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler,
} from 'chart.js';

Chart.register(ArcElement, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler);

export const PALETTE = ['#6c8cff', '#a06cff', '#ffd166', '#06d6a0', '#ef476f', '#f78c6b', '#118ab2'];

export const DOUGHNUT_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#c9c9d1', boxWidth: 12 } } },
};

export const LINE_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: '#9a9aa5' }, grid: { color: '#23232b' } },
    y: { ticks: { color: '#9a9aa5' }, grid: { color: '#23232b' }, beginAtZero: true },
  },
};
