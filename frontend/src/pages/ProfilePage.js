import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Image, Spinner } from 'react-bootstrap';
import axios from '../api/axiosConfig';
import userService from '../api/user.service';
import { useNavigate } from 'react-router-dom';

const ProfilePage = () => {
  const [user, setUser] = useState({ nom_complet: '', email: '', login: '', avatar_url: '' });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await userService.getCurrentUser();
      setUser(response.data);
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError('Failed to fetch profile data.');
      if (err.response && err.response.status === 401) {
        navigate('/login');
      }
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await axios.put('/api/users/profile', {
        nom_complet: user.nom_complet,
        email: user.email,
      });
      setMessage(response.data.message);
      fetchProfile();
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.response?.data?.error || 'Failed to update profile.');
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    try {
      const response = await axios.put('/api/users/password', {
        currentPassword,
        newPassword,
      });
      setMessage(response.data.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      console.error('Error updating password:', err);
      setError(err.response?.data?.error || 'Failed to update password.');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setError('Seules les images (JPEG, JPG, PNG, GIF) sont autorisées');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('La taille du fichier ne doit pas dépasser 5 MB');
      return;
    }

    setSelectedFile(file);
    setError('');

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = async () => {
    if (!selectedFile) {
      setError('Veuillez sélectionner une image');
      return;
    }

    setUploading(true);
    setMessage('');
    setError('');

    try {
      const response = await userService.uploadAvatar(selectedFile);
      setMessage(response.data.message);
      setSelectedFile(null);
      setPreviewUrl(null);
      fetchProfile(); // Refresh to show new avatar
    } catch (err) {
      console.error('Error uploading avatar:', err);
      setError(err.response?.data?.error || 'Erreur lors du téléchargement');
    } finally {
      setUploading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '';
    return name.split(' ').map(p => p[0]).join('').toUpperCase();
  };

  const getAvatarUrl = () => {
    if (user.avatar_url) {
      return `http://localhost:5000${user.avatar_url}`;
    }
    return null;
  };

  return (
    <Container className="mt-4">
      <h2 className="mb-4">⚙️ Paramètres du Profil</h2>

      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      <Row>
        <Col md={4}>
          {/* Avatar Card */}
          <Card className="mb-4">
            <Card.Header><strong>Photo de Profil</strong></Card.Header>
            <Card.Body className="text-center">
              {/* Current Avatar */}
              <div className="mb-3">
                {getAvatarUrl() ? (
                  <Image
                    src={getAvatarUrl()}
                    roundedCircle
                    width={150}
                    height={150}
                    className="mb-3"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    className="bg-primary text-white d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3"
                    style={{ width: '150px', height: '150px', fontSize: '3rem' }}
                  >
                    {getInitials(user.nom_complet)}
                  </div>
                )}
              </div>

              {/* Preview */}
              {previewUrl && (
                <div className="mb-3">
                  <p className="text-muted mb-2">Aperçu:</p>
                  <Image
                    src={previewUrl}
                    roundedCircle
                    width={100}
                    height={100}
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              )}

              {/* File Input */}
              <Form.Group className="mb-3">
                <Form.Label className="btn btn-outline-primary w-100">
                  📁 Choisir une image
                  <Form.Control
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                  />
                </Form.Label>
                <small className="text-muted d-block">
                  JPG, PNG, GIF (max 5 MB)
                </small>
              </Form.Group>

              {/* Upload Button */}
              {selectedFile && (
                <Button
                  variant="success"
                  onClick={handleAvatarUpload}
                  disabled={uploading}
                  className="w-100"
                >
                  {uploading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Téléchargement...
                    </>
                  ) : (
                    '📤 Télécharger'
                  )}
                </Button>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col md={8}>
          {/* User Information Card */}
          <Card className="mb-4">
            <Card.Header><strong>Informations Personnelles</strong></Card.Header>
            <Card.Body>
              <Form onSubmit={handleProfileUpdate}>
                <Form.Group className="mb-3">
                  <Form.Label>Nom Complet</Form.Label>
                  <Form.Control
                    type="text"
                    value={user.nom_complet}
                    onChange={(e) => setUser({ ...user, nom_complet: e.target.value })}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    value={user.email}
                    onChange={(e) => setUser({ ...user, email: e.target.value })}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Login (Nom d'utilisateur)</Form.Label>
                  <Form.Control
                    type="text"
                    value={user.login}
                    disabled
                  />
                  <Form.Text className="text-muted">
                    Le login ne peut pas être modifié
                  </Form.Text>
                </Form.Group>

                <Button type="submit" variant="primary">
                  💾 Mettre à jour le profil
                </Button>
              </Form>
            </Card.Body>
          </Card>

          {/* Change Password Card */}
          <Card className="mb-4">
            <Card.Header><strong>Changer le Mot de Passe</strong></Card.Header>
            <Card.Body>
              <Form onSubmit={handlePasswordUpdate}>
                <Form.Group className="mb-3">
                  <Form.Label>Mot de passe actuel</Form.Label>
                  <Form.Control
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Nouveau mot de passe</Form.Label>
                  <Form.Control
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Confirmer le nouveau mot de passe</Form.Label>
                  <Form.Control
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </Form.Group>

                <Button type="submit" variant="primary">
                  🔒 Changer le mot de passe
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ProfilePage;
