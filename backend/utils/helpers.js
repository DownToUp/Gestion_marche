// Générer un ID de marché unique
const generateMarcheId = () => {
  const year = new Date().getFullYear().toString().slice(-2);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `M${random}/${year}`;
};

// Générer un ID d'avenant
const generateAvenantId = (marcheId) => {
  return `AV${marcheId.substring(1)}`;
};

// Formater les montants
const formatMontant = (montant) => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR'
  }).format(montant);
};

// Calculer le pourcentage de livraison
const calculerPourcentageLivraison = (quantiteCommandee, quantiteLivree) => {
  if (!quantiteCommandee || quantiteCommandee === 0) return 0;
  return ((quantiteLivree / quantiteCommandee) * 100).toFixed(2);
};

// Valider une date
const isValidDate = (dateString) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

module.exports = {
  generateMarcheId,
  generateAvenantId,
  formatMontant,
  calculerPourcentageLivraison,
  isValidDate
};