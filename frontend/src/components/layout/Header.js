import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Dropdown } from 'react-bootstrap';
import notificationService from '../../api/notification.service';
import userService from '../../api/user.service';

const Header = () => {
  const [user, setUser] = useState({
    nom_complet: '',
    avatar_url: null,
  });

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch user info and notifications on mount
  useEffect(() => {
    fetchUserInfo();
    fetchNotifications();

    // WebSocket Connection
    const ws = new WebSocket('ws://localhost:5000');

    ws.onopen = () => {
      console.log('✅ WebSocket connecté');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('📩 Notification reçue:', data);

        // Mettre à jour les notifications et le compteur
        setNotifications(prev => [data, ...prev]);
        setUnreadCount(prev => prev + 1);
      } catch (err) {
        console.error('Erreur parsing WebSocket message:', err);
      }
    };

    ws.onclose = () => {
      console.log('🔌 WebSocket déconnecté');
    };

    // Auto-refresh notifications every 30 seconds (fallback)
    const interval = setInterval(fetchNotifications, 30000);

    return () => {
      clearInterval(interval);
      ws.close();
    };
  }, []);

  const fetchUserInfo = async () => {
    try {
      const response = await userService.getCurrentUser();
      setUser(response.data);
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const [notifResponse, countResponse] = await Promise.all([
        notificationService.getNotifications(),
        notificationService.getUnreadCount()
      ]);

      setNotifications(notifResponse.data);
      setUnreadCount(countResponse.data.count);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  const getInitials = (name) => {
    if (!name) return '';
    return name.split(' ').map(p => p[0]).join('').toUpperCase();
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await notificationService.markAsRead(notification.id);
        setNotifications(prev =>
          prev.map(n =>
            n.id === notification.id ? { ...n, is_read: true } : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffMins < 1440) return `Il y a ${Math.floor(diffMins / 60)} h`;
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm">
      <div className="container-fluid d-flex align-items-center justify-content-between">
        {/* Search Bar */}
        <form className="d-flex" onSubmit={e => e.preventDefault()}>
          <input
            className="form-control me-2"
            type="search"
            placeholder="Rechercher..."
            aria-label="Search"
          />
          <button className="btn btn-outline-success" type="submit">
            Rechercher
          </button>
        </form>

        <div className="d-flex align-items-center">
          {/* Notification Bell */}
          <Dropdown align="end">
            <Dropdown.Toggle variant="link" className="position-relative me-3" id="dropdown-notif" aria-label="Notifications">
              <span role="img" aria-label="notifications" style={{ fontSize: '1rem' }}>🔔</span>
              {unreadCount > 0 && (
                <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle">
                  {unreadCount}
                </Badge>
              )}
            </Dropdown.Toggle>
            <Dropdown.Menu style={{ minWidth: '320px', maxHeight: '400px', overflowY: 'auto' }}>
              <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
                <h6 className="mb-0">Notifications</h6>
                {unreadCount > 0 && (
                  <button
                    className="btn btn-sm btn-link p-0 text-decoration-none"
                    onClick={handleMarkAllRead}
                  >
                    Tout marquer comme lu
                  </button>
                )}
              </div>
              {loading ? (
                <Dropdown.ItemText className="text-center py-3">
                  Chargement...
                </Dropdown.ItemText>
              ) : notifications.length === 0 ? (
                <Dropdown.ItemText className="text-center py-3">
                  Aucune notification
                </Dropdown.ItemText>
              ) : (
                notifications.map(notif => (
                  <Dropdown.Item
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={!notif.is_read ? 'bg-light' : ''}
                  >
                    <div className="d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start">
                        <span className="fw-bold" style={{ fontSize: '0.85rem' }}>
                          {notif.type === 'login' ? '🔐 Connexion' :
                            notif.type === 'create' ? '➕ Création' :
                              notif.type === 'update' ? '✏️ Modification' :
                                notif.type === 'delete' ? '🗑️ Suppression' : '📌'}
                        </span>
                        <small className="text-muted">{formatDate(notif.created_at)}</small>
                      </div>
                      <small className="text-wrap">{notif.message}</small>
                    </div>
                  </Dropdown.Item>
                ))
              )}
            </Dropdown.Menu>
          </Dropdown>

          {/* Avatar */}
          {user.avatar_url ? (
            <img
              src={`http://localhost:5000${user.avatar_url}`}
              alt="Avatar"
              className="rounded-circle me-2"
              width={40}
              height={40}
              style={{ objectFit: 'cover' }}
            />
          ) : (
            <div
              className="bg-primary text-white d-flex align-items-center justify-content-center rounded-circle me-2"
              style={{ width: '40px', height: '40px' }}
            >
              {getInitials(user.nom_complet)}
            </div>
          )}

          {/* User Dropdown */}
          <Dropdown align="end">
            <Dropdown.Toggle variant="link" className="d-flex align-items-center text-dark text-decoration-none" id="dropdown-user">
              <strong>{user.nom_complet}</strong>
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item as={Link} to="/profile">Profil</Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item onClick={handleLogout}>Déconnexion</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </div>
    </nav>
  );
};

export default Header;