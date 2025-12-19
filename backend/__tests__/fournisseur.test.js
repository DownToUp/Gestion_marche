const request = require('supertest');
const express = require('express');
const fournisseurRoutes = require('../routes/fournisseur.routes');
const authRoutes = require('../routes/auth.routes'); // 1. Importer les routes d'authentification
const pool = require('../config/db'); // Importer le pool pour pouvoir le fermer

// Nous créons une mini-application Express juste pour les tests
const app = express();
app.use(express.json());
app.use('/fournisseurs', fournisseurRoutes);
app.use('/auth', authRoutes); // 2. Monter les routes d'auth sur l'app de test

let token; // Variable pour stocker le token d'un utilisateur standard
let adminToken; // Variable pour stocker le token d'un admin

// Avant tous les tests, on se connecte pour récupérer les tokens
beforeAll(async () => {
  // NOTE: Assurez-vous que ces utilisateurs existent dans votre base de données de test
  const userRes = await request(app)
    .post('/auth/login')
    .send({ login: 'testuser', password: 'password' }); // Utilisateur avec privilège 'user'
  token = userRes.body.token;

  const adminRes = await request(app)
    .post('/auth/login')
    .send({ login: 'admin', password: 'password' }); // Utilisateur avec privilège 'admin'
  adminToken = adminRes.body.token;
});

// Fermer le pool de connexions après que tous les tests de ce fichier soient terminés
afterAll(() => {
  pool.end();
});

describe('Routes Fournisseur', () => {

  // Test pour la route GET /fournisseurs
  it('devrait récupérer la liste de tous les fournisseurs', async () => {
    const res = await request(app).get('/fournisseurs');
    
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  // --- Tests pour les routes protégées ---

  it('devrait refuser la création d\'un fournisseur sans token (401)', async () => {
    const res = await request(app)
      .post('/fournisseurs')
      .send({ codfour: 'FTEST01', designation: 'Fournisseur de Test' });

    expect(res.statusCode).toEqual(401);
  });

  it('devrait autoriser la création d\'un fournisseur avec un token valide', async () => {
    const res = await request(app)
      .post('/fournisseurs')
      .set('Authorization', `Bearer ${token}`) // 3. On utilise le token
      .send({ codfour: 'FTEST02', designation: 'Fournisseur Autorisé' });

    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('codfour', 'FTEST02');

    // Nettoyage : supprimer le fournisseur créé pour ne pas polluer la base
    await request(app).delete(`/fournisseurs/FTEST02`).set('Authorization', `Bearer ${adminToken}`);
  });

  it('devrait refuser la suppression d\'un fournisseur à un utilisateur non-admin (403)', async () => {
    const res = await request(app).delete('/fournisseurs/un-id-quelconque').set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(403); // 403 Forbidden = non autorisé
  });

});