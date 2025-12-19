import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const ProgressChart = ({ data }) => {
  // Trier les données par pourcentage d'avancement
  const sortedData = [...data].sort((a, b) =>
    (parseFloat(a.pourcentage_avancement) || 0) - (parseFloat(b.pourcentage_avancement) || 0)
  );

  // Créer des tranches de progression (0-20%, 21-40%, etc.)
  const progressRanges = [
    { min: 0, max: 20, label: '0-20%', color: 'rgba(220, 53, 69, 0.8)' },
    { min: 21, max: 40, label: '21-40%', color: 'rgba(255, 193, 7, 0.8)' },
    { min: 41, max: 60, label: '41-60%', color: 'rgba(23, 162, 184, 0.8)' },
    { min: 61, max: 80, label: '61-80%', color: 'rgba(0, 123, 255, 0.8)' },
    { min: 81, max: 100, label: '81-100%', color: 'rgba(40, 167, 69, 0.8)' }
  ];

  const rangeCounts = progressRanges.map(range => {
    return sortedData.filter(item => {
      const progress = parseFloat(item.pourcentage_avancement) || 0;
      return progress >= range.min && progress <= range.max;
    }).length;
  });

  // Données cumulées pour la courbe
  const cumulativeData = rangeCounts.reduce((acc, count, index) => {
    acc.push((acc[index - 1] || 0) + count);
    return acc;
  }, []);

  const chartData = {
    labels: progressRanges.map(range => range.label),
    datasets: [
      {
        label: 'Nombre de Marchés',
        data: rangeCounts,
        borderColor: 'rgba(0, 123, 255, 1)',
        backgroundColor: 'rgba(0, 123, 255, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgba(0, 123, 255, 1)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      },
      {
        label: 'Cumul Progressif',
        data: cumulativeData,
        borderColor: 'rgba(40, 167, 69, 1)',
        backgroundColor: 'rgba(40, 167, 69, 0.1)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        tension: 0.4,
        pointBackgroundColor: 'rgba(40, 167, 69, 1)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      }
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
            weight: 'bold'
          }
        }
      },
      title: {
        display: true,
        text: 'Distribution des Pourcentages d\'Avancement des Marchés',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: 20
      },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.8)',
        titleColor: 'white',
        bodyColor: 'white',
        callbacks: {
          label: function(context) {
            const label = context.dataset.label || '';
            const value = context.parsed.y;
            const total = data.length;
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} marché(s) (${percentage}%)`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0,0,0,0.1)'
        },
        ticks: {
          stepSize: 1
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          font: {
            weight: 'bold'
          }
        }
      }
    },
    interaction: {
      mode: 'index',
      intersect: false,
    },
  };

  return (
    <div style={{ height: '400px', width: '100%' }}>
      <Line data={chartData} options={options} />
    </div>
  );
};

export default ProgressChart;