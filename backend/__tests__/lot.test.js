const request = require('supertest');
const express = require('express');
const marcheRoutes = require('../routes/marche.routes');
const authRoutes = require('../routes/auth.routes');
const pool = require('../config/db');

const app = express();
app.use(express.json());
app.use('/api/marches', marcheRoutes);
app.use('/auth', authRoutes);

let token;
let createdMarcheId;
let createdLotId;
let createdArticleCode = 'ART_TEST_ALLOC';
let createdBenefId = 'BEN_TEST_ALLOC';

beforeAll(async () => {
    // Login
    const userRes = await request(app)
        .post('/auth/login')
        .send({ login: 'admin', password: 'password' }); // Assuming admin exists
    token = userRes.body.token;

    // Create test data directly in DB to avoid dependency on other routes working perfectly
    // Create Marche
    const marcheRes = await pool.query("INSERT INTO marche (reference, objet, codfam, codfour, date_marche) VALUES ('MARCHE_TEST', 'Test Allocation', 'FAM1', 'FOUR1', NOW()) RETURNING id_marche");
    createdMarcheId = marcheRes.rows[0].id_marche;

    // Create Lot
    const lotRes = await pool.query("INSERT INTO lot (numero_lot, designation, id_marche) VALUES ('LOT1', 'Lot Test', $1) RETURNING id_lot", [createdMarcheId]);
    createdLotId = lotRes.rows[0].id_lot;

    // Create Article (ensure it exists in article table first if FK needed, assuming simple text for now or existing)
    // Actually article table usually holds the definition. Let's assume ART_TEST_ALLOC exists or insert it.
    await pool.query("INSERT INTO article (codart, designation) VALUES ($1, 'Article Test') ON CONFLICT (codart) DO NOTHING", [createdArticleCode]);

    // Add Article to Lot
    await pool.query("INSERT INTO ligne_article_lot (id_lot, codart, quantite, prix_unitaire) VALUES ($1, $2, 100, 10)", [createdLotId, createdArticleCode]);

    // Create Beneficiaire
    await pool.query("INSERT INTO beneficiaire (codbeni, nom, prenom) VALUES ($1, 'Benef', 'Test') ON CONFLICT (codbeni) DO NOTHING", [createdBenefId]);
});

afterAll(async () => {
    // Cleanup
    if (createdLotId) {
        await pool.query("DELETE FROM ligne_article_beneficiaire WHERE id_ligne IN (SELECT id_ligne FROM ligne_article_lot WHERE id_lot = $1)", [createdLotId]);
        await pool.query("DELETE FROM ligne_article_lot WHERE id_lot = $1", [createdLotId]);
        await pool.query("DELETE FROM lot WHERE id_lot = $1", [createdLotId]);
    }
    if (createdMarcheId) {
        await pool.query("DELETE FROM marche WHERE id_marche = $1", [createdMarcheId]);
    }
    await pool.query("DELETE FROM article WHERE codart = $1", [createdArticleCode]);
    await pool.query("DELETE FROM beneficiaire WHERE codbeni = $1", [createdBenefId]);

    pool.end();
});

describe('POST /api/marches/lots/:idLot/allocate', () => {
    it('should allocate beneficiaries successfully', async () => {
        const res = await request(app)
            .post(`/api/marches/lots/${createdLotId}/allocate`)
            .set('Authorization', `Bearer ${token}`)
            .send({
                codart: createdArticleCode,
                allocations: [
                    { id_benef: createdBenefId, quantite_benef: 40 }
                ]
            });

        expect(res.statusCode).toEqual(201);
        expect(res.body.totalAllocated).toEqual(40);
        expect(res.body.quantiteDisponible).toEqual(60);
    });

    it('should fail if allocation exceeds available quantity', async () => {
        const res = await request(app)
            .post(`/api/marches/lots/${createdLotId}/allocate`)
            .set('Authorization', `Bearer ${token}`)
            .send({
                codart: createdArticleCode,
                allocations: [
                    { id_benef: createdBenefId, quantite_benef: 150 } // Total 100 available
                ]
            });

        expect(res.statusCode).toEqual(400);
        expect(res.body.error).toMatch(/dépasse la quantité disponible/);
    });

    it('should fail if article not found in lot', async () => {
        const res = await request(app)
            .post(`/api/marches/lots/${createdLotId}/allocate`)
            .set('Authorization', `Bearer ${token}`)
            .send({
                codart: 'UNKNOWN_ART',
                allocations: [
                    { id_benef: createdBenefId, quantite_benef: 10 }
                ]
            });

        expect(res.statusCode).toEqual(404);
    });
});
