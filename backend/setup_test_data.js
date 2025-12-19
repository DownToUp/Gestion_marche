const pool = require('./config/db');

async function setup() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // --- CREATE TABLES IF NOT EXIST ---

        // Unite
        await client.query(`CREATE TABLE IF NOT EXISTS unite (
            codunitee SERIAL PRIMARY KEY,
            designation VARCHAR(100) NOT NULL
        )`);

        // Famille
        await client.query(`CREATE TABLE IF NOT EXISTS famille (
            codfam SERIAL PRIMARY KEY,
            famille VARCHAR(100),
            codclas INTEGER
        )`);

        // Article
        await client.query(`CREATE TABLE IF NOT EXISTS article (
            codart VARCHAR(50) PRIMARY KEY,
            designation VARCHAR(150) NOT NULL,
            codfam INTEGER REFERENCES famille(codfam),
            unite INTEGER REFERENCES unite(codunitee),
            pu NUMERIC(12,2)
        )`);

        // Fournisseur
        await client.query(`CREATE TABLE IF NOT EXISTS fournisseur (
            codfour SERIAL PRIMARY KEY,
            designation VARCHAR(150)
        )`);

        // Beneficiaire
        await client.query(`CREATE TABLE IF NOT EXISTS beneficiaire (
            codbeni SERIAL PRIMARY KEY,
            beneficiaire VARCHAR(150) NOT NULL
        )`);

        // Marche
        await client.query(`CREATE TABLE IF NOT EXISTS marche (
            id_marche SERIAL PRIMARY KEY,
            reference VARCHAR(150) UNIQUE NOT NULL,
            objet VARCHAR(200),
            codfour INTEGER REFERENCES fournisseur(codfour)
        )`);

        // Art_Document (Stock on Market)
        await client.query(`CREATE TABLE IF NOT EXISTS art_document (
            doc_id INTEGER,
            codart VARCHAR(50),
            quantite_totale NUMERIC(12,2) DEFAULT 0,
            quantite_commandee NUMERIC(12,2) DEFAULT 0,
            PRIMARY KEY (doc_id, codart)
        )`);

        // Etat Besoin
        await client.query(`CREATE TABLE IF NOT EXISTS etatbesoin (
            num SERIAL PRIMARY KEY,
            codbeni INTEGER REFERENCES beneficiaire(codbeni),
            date DATE,
            reference VARCHAR(150),
            projet VARCHAR(150)
        )`);

        // Art Etat Besoin
        await client.query(`CREATE TABLE IF NOT EXISTS artetatbesoin (
            num INTEGER REFERENCES etatbesoin(num) ON DELETE CASCADE,
            codbeni INTEGER REFERENCES beneficiaire(codbeni),
            codart VARCHAR(50) REFERENCES article(codart),
            qteall NUMERIC(12,2),
            qte_servie NUMERIC(12,2) DEFAULT 0,
            PRIMARY KEY (num, codart)
        )`);

        // Commande
        await client.query(`CREATE TABLE IF NOT EXISTS commande (
            numcommande SERIAL PRIMARY KEY,
            datcommande DATE,
            reference VARCHAR(150),
            observation TEXT,
            codbeni INTEGER REFERENCES beneficiaire(codbeni),
            codfour INTEGER REFERENCES fournisseur(codfour)
        )`);

        // Art Commande
        await client.query(`CREATE TABLE IF NOT EXISTS artcommande (
            numcommande INTEGER REFERENCES commande(numcommande) ON DELETE CASCADE,
            codart VARCHAR(50) REFERENCES article(codart),
            quantite NUMERIC(12,2),
            marche_id INTEGER REFERENCES marche(id_marche),
            PRIMARY KEY (numcommande, codart)
        )`);

        console.log('✅ Tables created/verified.');

        // --- INSERT TEST DATA ---

        // Beneficiaire
        const benRes = await client.query(`INSERT INTO beneficiaire (beneficiaire) VALUES ('Test Beneficiary') RETURNING codbeni`);
        const codbeni = benRes.rows[0].codbeni;
        console.log(`✅ Beneficiary created: ${codbeni}`);

        // Unite & Famille & Article
        const uniteRes = await client.query("INSERT INTO unite (designation) VALUES ('U') RETURNING codunitee");
        const codunite = uniteRes.rows[0].codunitee;

        const famRes = await client.query("INSERT INTO famille (famille, codclas) VALUES ('Test Family', 1) RETURNING codfam");
        const codfam = famRes.rows[0].codfam;

        let codart = 'ART_TEST_01';
        // Check if article exists (since we use fixed ID)
        const artCheck = await client.query('SELECT codart FROM article WHERE codart = $1', [codart]);
        if (artCheck.rowCount === 0) {
            await client.query(
                "INSERT INTO article (codart, designation, codfam, unite, pu) VALUES ($1, 'Test Article', $2, $3, 100)",
                [codart, codfam, codunite]
            );
        }
        console.log(`✅ Article used: ${codart}`);

        // Fournisseur & Marche
        const fourRes = await client.query("INSERT INTO fournisseur (designation) VALUES ('Test Supplier') RETURNING codfour");
        const codfour = fourRes.rows[0].codfour;

        const marcheRes = await client.query(
            "INSERT INTO marche (reference, objet, codfour) VALUES ('MARCHE_TEST_' || floor(random() * 10000), 'Test Market', $1) RETURNING id_marche",
            [codfour]
        );
        const doc_id = marcheRes.rows[0].id_marche;
        console.log(`✅ Marche created: ${doc_id}`);

        // Art_Document
        await client.query(
            "INSERT INTO art_document (doc_id, codart, quantite_totale, quantite_commandee) VALUES ($1, $2, 1000, 0)",
            [doc_id, codart]
        );

        // Etat Besoin & Art Etat Besoin
        const besoinRes = await client.query(
            "INSERT INTO etatbesoin (codbeni, date, reference) VALUES ($1, NOW(), 'BESOIN_TEST_01') RETURNING num",
            [codbeni]
        );
        const numBesoin = besoinRes.rows[0].num;

        await client.query(
            "INSERT INTO artetatbesoin (num, codbeni, codart, qteall, qte_servie) VALUES ($1, $2, $3, 100, 0)",
            [numBesoin, codbeni, codart]
        );
        console.log(`✅ Need created: 100 for Article ${codart}`);

        await client.query('COMMIT');

        console.log('\n--- DATA FOR VERIFICATION ---');
        console.log(JSON.stringify({ codbeni, codart, doc_id }));

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Error setting up test data:', err.message);
        if (err.detail) console.error('Detail:', err.detail);
    } finally {
        client.release();
        process.exit();
    }
}

setup();
