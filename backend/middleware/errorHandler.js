const errorHandler = (err, req, res, next) => {
  console.error('Erreur:', err);

  // Erreur de validation PostgreSQL
  if (err.code === '23505') {
    return res.status(400).json({
      success: false,
      message: 'Doublon détecté. Cet enregistrement existe déjà.'
    });
  }

  // Erreur de clé étrangère
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Référence invalide. L\'élément référencé n\'existe pas.'
    });
  }

  // Erreur JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token invalide.'
    });
  }

  // Erreur par défaut
  res.status(500).json({
    success: false,
    message: 'Erreur interne du serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
};

module.exports = errorHandler;