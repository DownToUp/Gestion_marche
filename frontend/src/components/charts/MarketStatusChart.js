import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const MarketStatusChart = ({ data }) => {
  // Compter les marchés par statut
  const statusCount = data.reduce((acc, item) => {
    const status = item.etat || 'en_cours';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  const chartData = {
    labels: Object.keys(statusCount).map(status => {
      const labels = {
        'en_cours': 'En Cours',
        'termine': 'Terminé',
        'annule': 'Annulé',
        'suspendu': 'Suspendu'
      };
      return labels[status] || status;
    }),
    datasets: [
      {
        data: Object.values(statusCount),
        backgroundColor: [
          'rgba(255, 193, 7, 0.8)',   // Jaune pour en_cours
          'rgba(40, 167, 69, 0.8)',   // Vert pour termine
          'rgba(220, 53, 69, 0.8)',   // Rouge pour annule
          'rgba(108, 117, 125, 0.8)', // Gris pour suspendu
        ],
        borderColor: [
          'rgba(255, 193, 7, 1)',
          'rgba(40, 167, 69, 1)',
          'rgba(220, 53, 69, 1)',
          'rgba(108, 117, 125, 1)',
        ],
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            size: 12,
            weight: 'bold'
          }
        }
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
    <div style={{ height: '300px', width: '100%' }}>
      <Doughnut data={chartData} options={options} />
    </div>
  );
};

export default MarketStatusChart;