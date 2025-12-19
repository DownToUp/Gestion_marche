// Migration: Créer structure complète avec lots
const { Pool } = require('pg');

const pool = new Pool({
  user: 'raouf',
  host: 'localhost',
  database: 'Gestion_marches',
  password: '12345678',
  port: 5432,
});

async function runMigration() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN'); // Démarrer la transaction
    console.log('🔄 Migration vers structure avec lots...\n');

    // 1. Créer table lot
    console.log('1️⃣ Création table lot...');
    // Supprimer l'ancienne table si elle existe pour une recréation propre
    await client.query(`DROP TABLE IF EXISTS lot CASCADE`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS lot (
        id_lot SERIAL PRIMARY KEY,
        id_marche INTEGER NOT NULL REFERENCES marche(id_marche) ON DELETE CASCADE,
        numero_lot VARCHAR(10) NOT NULL,
        designation VARCHAR(255) NOT NULL,
        localisation VARCHAR(255),
        montant_lot DECIMAL(15,3) DEFAULT 0,
        observation TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(id_marche, numero_lot)
      )
    `);
    console.log('✅ Table lot créée\n');

    // 2. Supprimer ancienne table ligne_article_marche et recréer comme ligne_article_lot
    console.log('2️⃣ Recréation table ligne_article_lot...');
    await client.query(`DROP TABLE IF EXISTS ligne_article_beneficiaire CASCADE`);
    await client.query(`DROP TABLE IF EXISTS ligne_article_marche CASCADE`);

    await client.query(`
      CREATE TABLE ligne_article_lot (
        id_ligne SERIAL PRIMARY KEY,
        id_lot INTEGER NOT NULL REFERENCES lot(id_lot) ON DELETE CASCADE,
        codart VARCHAR(20) NOT NULL REFERENCES article(codart) ON DELETE RESTRICT,
        quantite DECIMAL(10,2) NOT NULL CHECK (quantite > 0),
        prix_unitaire DECIMAL(15,3) NOT NULL CHECK (prix_unitaire >= 0),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(id_lot, codart)
      )
    `);
    console.log('✅ Table ligne_article_lot créée\n');

    // 3. Recréer table ligne_article_beneficiaire avec nouvelle FK
    console.log('3️⃣ Recréation table ligne_article_beneficiaire...');
    await client.query(`
      CREATE TABLE ligne_article_beneficiaire (
        id_ligne_benef SERIAL PRIMARY KEY,
        id_ligne INTEGER NOT NULL REFERENCES ligne_article_lot(id_ligne) ON DELETE CASCADE,
        id_benef INTEGER NOT NULL REFERENCES beneficiaire(codbeni) ON DELETE CASCADE,
        quantite_benef DECIMAL(10,2) NOT NULL CHECK (quantite_benef > 0),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(id_ligne, id_benef)
      )
    `);
    console.log('✅ Table ligne_article_beneficiaire recréée\n');

    // 4. Index
    console.log('4️⃣ Création des index...');
    await client.query(`CREATE INDEX IF NOT EXISTS idx_lot_id_marche ON lot(id_marche)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ligne_article_lot_id_lot ON ligne_article_lot(id_lot)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ligne_article_lot_codart ON ligne_article_lot(codart)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ligne_article_benef_id_ligne ON ligne_article_beneficiaire(id_ligne)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_ligne_article_benef_id_benef ON ligne_article_beneficiaire(id_benef)`);
    console.log('✅ Index créés\n');

    // 5. Triggers updated_at pour lot
    console.log('5️⃣ Création triggers...');
    await client.query(`
      CREATE OR REPLACE FUNCTION update_lot_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS trigger_update_lot_updated_at ON lot
    `);

    await client.query(`
      CREATE TRIGGER trigger_update_lot_updated_at
      BEFORE UPDATE ON lot
      FOR EACH ROW
      EXECUTE FUNCTION update_lot_updated_at()
    `);

    // Trigger pour ligne_article_lot
    await client.query(`
      CREATE OR REPLACE FUNCTION update_ligne_article_lot_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS trigger_update_ligne_article_lot_updated_at ON ligne_article_lot
    `);

    await client.query(`
      CREATE TRIGGER trigger_update_ligne_article_lot_updated_at
      BEFORE UPDATE ON ligne_article_lot
      FOR EACH ROW
      EXECUTE FUNCTION update_ligne_article_lot_updated_at()
    `);

    // Trigger pour ligne_article_beneficiaire
    await client.query(`
      CREATE OR REPLACE FUNCTION update_ligne_article_beneficiaire_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS trigger_update_ligne_article_beneficiaire_updated_at ON ligne_article_beneficiaire
    `);

    await client.query(`
      CREATE TRIGGER trigger_update_ligne_article_beneficiaire_updated_at
      BEFORE UPDATE ON ligne_article_beneficiaire
      FOR EACH ROW
      EXECUTE FUNCTION update_ligne_article_beneficiaire_updated_at()
    `);
    console.log('✅ Triggers updated_at créés\n');

    // 6. Trigger validation quantités bénéficiaires
    console.log('6️⃣ Trigger validation quantités...');
    await client.query(`
      CREATE OR REPLACE FUNCTION check_beneficiaire_quantite_total()
      RETURNS TRIGGER AS $$
      DECLARE
        total_ligne DECIMAL(10,2);
        sum_benef DECIMAL(10,2);
      BEGIN
        SELECT quantite INTO total_ligne
        FROM ligne_article_lot
        WHERE id_ligne = NEW.id_ligne;

        SELECT COALESCE(SUM(quantite_benef), 0) INTO sum_benef
        FROM ligne_article_beneficiaire
        WHERE id_ligne = NEW.id_ligne
          AND (TG_OP = 'INSERT' OR id_ligne_benef != NEW.id_ligne_benef);

        sum_benef := sum_benef + NEW.quantite_benef;

        IF sum_benef > total_ligne THEN
          RAISE EXCEPTION 'La somme des quantites assignees (%) depasse la quantite totale disponible (%)', sum_benef, total_ligne;
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS trigger_check_beneficiaire_quantite ON ligne_article_beneficiaire
    `);

    await client.query(`
      CREATE TRIGGER trigger_check_beneficiaire_quantite
      BEFORE INSERT OR UPDATE ON ligne_article_beneficiaire
      FOR EACH ROW
      EXECUTE FUNCTION check_beneficiaire_quantite_total()
    `);
    console.log('✅ Trigger validation créé\n');

    console.log('🎉 Migration complète avec succès !\n');

    // Vérifier
    const check = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema='public' 
        AND table_name IN ('lot', 'ligne_article_lot', 'ligne_article_beneficiaire')
      ORDER BY table_name
    `);

    console.log('📋 Tables créées:');
    check.rows.forEach(t => console.log(`  ✅ ${t.table_name}`));

    await client.query('COMMIT'); // Valider la transaction

  } catch (error) {
    await client.query('ROLLBACK'); // Annuler la transaction en cas d'erreur
    console.error('\n❌ Erreur:', error.message);
    console.error(error.stack);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
