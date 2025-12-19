import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const SupplierAmountChart = ({ data }) => {
  // Grouper les données par fournisseur et calculer le montant total
  const supplierData = data.reduce((acc, item) => {
    const supplier = item.fournisseur_nom || 'Non spécifié';
    const amount = parseFloat(item.montant) || 0;

    if (!acc[supplier]) {
      acc[supplier] = {
        totalAmount: 0,
        count: 0
      };
    }

    acc[supplier].totalAmount += amount;
    acc[supplier].count += 1;

    return acc;
  }, {});

  // Trier par montant décroissant et prendre les 10 premiers
  const sortedSuppliers = Object.entries(supplierData)
    .sort(([,a], [,b]) => b.totalAmount - a.totalAmount)
    .slice(0, 10);

  const labels = sortedSuppliers.map(([supplier]) => {
    // Tronquer les noms trop longs
    return supplier.length > 20 ? supplier.substring(0, 17) + '...' : supplier;
  });

  const chartData = {
    labels,
    datasets: [
      {
        label: 'Montant Total (TND)',
        data: sortedSuppliers.map(([, data]) => data.totalAmount),
        backgroundColor: 'rgba(0, 123, 255, 0.6)',
        borderColor: 'rgba(0, 123, 255, 1)',
        borderWidth: 1,
        borderRadius: 4,
        borderSkipped: false,
      },
      {
        label: 'Nombre de Marchés',
        data: sortedSuppliers.map(([, data]) => data.count),
        backgroundColor: 'rgba(40, 167, 69, 0.6)',
        borderColor: 'rgba(40, 167, 69, 1)',
        borderWidth: 1,
        borderRadius: 4,
        borderSkipped: false,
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
        text: 'Montants et Nombre de Marchés par Fournisseur',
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
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.datasetIndex === 0) {
              // Montant
              label += new Intl.NumberFormat('fr-TN', {
                style: 'currency',
                currency: 'TND'
              }).format(context.parsed.y);
            } else {
              // Nombre
              label += context.parsed.y + ' marché(s)';
            }
            return label;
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
          callback: function(value, index, values) {
            if (this.chart.data.datasets[0].data[index] > 1000) {
              return (value / 1000).toFixed(1) + 'k';
            }
            return value;
          }
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          maxRotation: 45,
          minRotation: 45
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
      <Bar data={chartData} options={options} />
    </div>
  );
};

export default SupplierAmountChart;