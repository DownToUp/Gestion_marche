const getAllPermissions = (req, res) => {
  // In a real application, these might come from a database
  // or a more sophisticated configuration.
  const permissions = ['admin', 'user', 'editor', 'viewer', 'manager'];
  res.json({ success: true, permissions });
};

module.exports = {
  getAllPermissions,
};
