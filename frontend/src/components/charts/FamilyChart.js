import React from 'react';
import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const FamilyChart = ({ data }) => {
  // Compter les marchés par famille
  const familyCount = data.reduce((acc, item) => {
    // Essayer différents champs possibles pour la famille
    const family = item.famille || item.nom_famille || item.famille_nom || 'Non spécifié';
    acc[family] = (acc[family] || 0) + 1;
    return acc;
  }, {});

  // Couleurs pour les familles
  const colors = [
    'rgba(255, 99, 132, 0.8)',
    'rgba(54, 162, 235, 0.8)',
    'rgba(255, 205, 86, 0.8)',
    'rgba(75, 192, 192, 0.8)',
    'rgba(153, 102, 255, 0.8)',
    'rgba(255, 159, 64, 0.8)',
    'rgba(199, 199, 199, 0.8)',
    'rgba(83, 102, 255, 0.8)',
    'rgba(255, 99, 255, 0.8)',
    'rgba(99, 255, 132, 0.8)',
    'rgba(255, 179, 99, 0.8)',
    'rgba(179, 99, 255, 0.8)',
    'rgba(99, 255, 255, 0.8)',
    'rgba(255, 255, 99, 0.8)',
  ];

  const chartData = {
    labels: Object.keys(familyCount),
    datasets: [
      {
        data: Object.values(familyCount),
        backgroundColor: colors.slice(0, Object.keys(familyCount).length),
        borderColor: colors.slice(0, Object.keys(familyCount).length).map(color =>
          color.replace('0.8', '1')
        ),
        borderWidth: 2,
        hoverBorderWidth: 3,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          padding: 15,
          usePointStyle: true,
          font: {
            size: 11,
            weight: 'bold'
          },
          generateLabels: function(chart) {
            const data = chart.data;
            if (data.labels.length && data.datasets.length) {
              return data.labels.map((label, i) => {
                const value = data.datasets[0].data[i];
                const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                const percentage = ((value / total) * 100).toFixed(1);

                return {
                  text: `${label}: ${value} (${percentage}%)`,
                  fillStyle: data.datasets[0].backgroundColor[i],
                  strokeStyle: data.datasets[0].borderColor[i],
                  lineWidth: data.datasets[0].borderWidth,
                  hidden: false,
                  index: i
                };
              });
            }
            return [];
          }
        }
      },
      title: {
        display: true,
        text: 'Répartition des Marchés par Famille d\'Articles',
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
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} marché(s) (${percentage}%)`;
          }
        }
      }
    },
  };

  return (
    <div style={{ height: '400px', width: '100%', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: '600px' }}>
        <Pie data={chartData} options={options} />
      </div>
    </div>
  );
};

export default FamilyChart;