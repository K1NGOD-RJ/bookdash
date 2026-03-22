(function () {
  'use strict';

  var timelineAnnual = JSON.parse(document.getElementById('timeline-annual').textContent);
  var timelineMonthly = JSON.parse(document.getElementById('timeline-monthly').textContent);
  var formatData = JSON.parse(document.getElementById('format-data').textContent);
  var languageData = JSON.parse(document.getElementById('language-data').textContent);
  var countryData = JSON.parse(document.getElementById('country-data').textContent);

  var currentTimeView = 'ano';
  var timelineChart = null;

  var CHART_DEFAULTS = {
    color: '#e5e5e5',
    grid: '#222',
    tooltip: {
      backgroundColor: '#18181b',
      borderColor: '#333',
      borderWidth: 1,
      titleColor: '#fff',
      bodyColor: '#a1a1aa',
      padding: 10,
    },
  };

  // --- Timeline Chart ---
  function buildTimelineChart(data) {
    var ctx = document.getElementById('timeline-chart').getContext('2d');
    if (timelineChart) timelineChart.destroy();
    timelineChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map(function (d) { return d.label; }),
        datasets: [{
          label: 'Livros',
          data: data.map(function (d) { return d.count; }),
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239,68,68,0.1)',
          borderWidth: 3,
          pointBackgroundColor: '#ef4444',
          pointBorderColor: '#18181b',
          pointBorderWidth: 2,
          pointRadius: 4,
          tension: 0.3,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: CHART_DEFAULTS.tooltip,
        },
        scales: {
          x: {
            ticks: { color: '#666', font: { size: 12 } },
            grid: { color: CHART_DEFAULTS.grid, drawBorder: false },
          },
          y: {
            ticks: { color: '#666', font: { size: 12 }, precision: 0 },
            grid: { color: CHART_DEFAULTS.grid, drawBorder: false },
            beginAtZero: true,
          },
        },
      },
    });
  }

  // --- Countries Bar Chart ---
  function buildCountriesChart() {
    var top5 = countryData.slice(0, 5);
    var ctx = document.getElementById('countries-chart').getContext('2d');
    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: top5.map(function (d) { return d.name; }),
        datasets: [{
          label: 'Livros',
          data: top5.map(function (d) { return d.count; }),
          backgroundColor: '#ef4444',
          borderRadius: 4,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: CHART_DEFAULTS.tooltip,
        },
        scales: {
          x: {
            ticks: { color: '#666', font: { size: 12 }, precision: 0 },
            grid: { color: CHART_DEFAULTS.grid, drawBorder: false },
            beginAtZero: true,
          },
          y: {
            ticks: { color: '#a1a1aa', font: { size: 12 } },
            grid: { display: false },
          },
        },
      },
    });
  }

  // --- Pie / Doughnut Chart ---
  function buildDoughnutChart(canvasId, data, colors) {
    var ctx = document.getElementById(canvasId).getContext('2d');
    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(function (d) { return d.name; }),
        datasets: [{
          data: data.map(function (d) { return d.value; }),
          backgroundColor: colors,
          borderColor: '#18181b',
          borderWidth: 2,
          hoverOffset: 6,
        }],
      },
      options: {
        responsive: true,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#a1a1aa',
              padding: 12,
              font: { size: 12 },
              usePointStyle: true,
            },
          },
          tooltip: CHART_DEFAULTS.tooltip,
        },
      },
    });
  }

  // --- Toggle timeline view ---
  window.setTimeView = function (view) {
    currentTimeView = view;
    var data = view === 'ano' ? timelineAnnual : timelineMonthly;
    buildTimelineChart(data);

    document.getElementById('btn-annual').classList.toggle('active', view === 'ano');
    document.getElementById('btn-monthly').classList.toggle('active', view === 'mes');
  };

  // --- Init ---
  buildTimelineChart(timelineAnnual);
  buildCountriesChart();
  buildDoughnutChart('format-chart', formatData, ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#8b5cf6', '#f97316']);
  buildDoughnutChart('language-chart', languageData, ['#8b5cf6', '#ec4899', '#f97316', '#14b8a6', '#3b82f6', '#ef4444']);

})();
