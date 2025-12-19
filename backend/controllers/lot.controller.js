const pool = require('../config/db');
const logger = require('../services/logger.service');

/**
 * Get all available articles for lot composition
 */
exports.getAvailableArticles = async (req, res) => {
    try {
        const { search, codfam } = req.query;

        let query = `
            SELECT a.codart, a.designation, a.pu as prix_unitaire, a.unite,
                   f.codfam, f.famille, u.designation as unite_designation
            FROM article a
            LEFT JOIN famille f ON a.codfam = f.codfam
            LEFT JOIN unite u ON a.unite = u.codunitee
            WHERE 1=1
        `;
        const params = [];
        let paramCount = 0;

        if (search) {
            paramCount++;
            query += ` AND (a.designation ILIKE $${paramCount} OR a.codart ILIKE $${paramCount} OR f.famille ILIKE $${paramCount})`;
            params.push(`%${search}%`);
        }

        if (codfam) {
            paramCount++;
            query += ` AND a.codfam = $${paramCount}`;
            params.push(codfam);
        }

        query += ` ORDER BY a.codart`;

        const { rows } = await pool.query(query, params);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur lors de la récupération des articles disponibles', { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get all available beneficiaries for article allocation
 */
exports.getAvailableBeneficiaries = async (req, res) => {
    try {
        const { search } = req.query;

        let query = `
            SELECT codbeni as id_beneficiaire, beneficiaire as nom,
                   codbeni, beneficiaire
            FROM beneficiaire
            WHERE 1=1
        `;
        const params = [];
        let paramCount = 0;

        if (search) {
            paramCount++;
            query += ` AND beneficiaire ILIKE $${paramCount}`;
            params.push(`%${search}%`);
        }

        query += ` ORDER BY beneficiaire`;

        const { rows } = await pool.query(query, params);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur lors de la récupération des bénéficiaires disponibles', { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get all existing lots from database
 */
exports.getAllLots = async (req, res) => {
    try {
        const { search, id_marche } = req.query;

        // Check what columns exist in lot table
        const lotColumnCheck = await pool.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'lot'
        `);

        const hasIdMarcheCol = lotColumnCheck.rows.some(r => r.column_name === 'id_marche');
        const hasNewStruct = lotColumnCheck.rows.some(r => r.column_name === 'nom_lot');
        const hasCreatedAtCol = lotColumnCheck.rows.some(r => r.column_name === 'created_at');

        // Check what marche table exists (only if id_marche column exists)
        let marcheTableName = null;
        if (hasIdMarcheCol) {
            const tableCheck = await pool.query(`
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema='public'
                AND table_name IN ('marche_unified', 'marche', 'doc_marche')
            `);

            if (tableCheck.rows.some(r => r.table_name === 'marche_unified')) {
                marcheTableName = 'marche_unified';
            } else if (tableCheck.rows.some(r => r.table_name === 'marche')) {
                marcheTableName = 'marche';
            } else if (tableCheck.rows.some(r => r.table_name === 'doc_marche')) {
                marcheTableName = 'doc_marche';
            }
        }

        // Check lot table structure
        const lotColumns = await pool.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'lot'
        `);

        const hasNewStructure = lotColumns.rows.some(r => r.column_name === 'nom_lot');
        const hasCreatedAt = lotColumns.rows.some(r => r.column_name === 'created_at');

        let query;
        const params = [];
        let paramCount = 0;

        if (marcheTableName && hasIdMarcheCol) {
            // Marche table exists and id_marche column exists, include marche info
            if (hasNewStruct) {
                // New structure with nom_lot, ref_lot, etc.
                query = `
                    SELECT l.id_lot, l.id_marche, l.nom_lot, l.ref_lot, l.prefixe,
                           m.reference as marche_reference, m.objet as marche_objet,
                           COUNT(la.id_lot_article) as nombre_articles
                    FROM lot l
                    LEFT JOIN ${marcheTableName} m ON l.id_marche = m.id
                    LEFT JOIN ligne_article_lot la ON l.id_lot = la.id_lot
                    WHERE 1=1
                `;

                if (search) {
                    paramCount++;
                    query += ` AND (l.nom_lot ILIKE $${paramCount} OR l.ref_lot ILIKE $${paramCount} OR m.reference ILIKE $${paramCount})`;
                    params.push(`%${search}%`);
                }

                if (id_marche) {
                    paramCount++;
                    query += ` AND l.id_marche = $${paramCount}`;
                    params.push(id_marche);
                }

                query += ` GROUP BY l.id_lot, l.id_marche, l.nom_lot, l.ref_lot, l.prefixe, m.reference, m.objet`;
            } else {
                // Old structure with designation, numero_lot, etc.
                query = `
                    SELECT l.id_lot, l.id_marche,
                           l.designation as nom_lot,
                           l.numero_lot as ref_lot,
                           l.localisation as prefixe,
                           m.reference as marche_reference, m.objet as marche_objet,
                           COUNT(la.id_lot_article) as nombre_articles
                    FROM lot l
                    LEFT JOIN ${marcheTableName} m ON l.id_marche = m.id
                    LEFT JOIN lot_article la ON l.id_lot = la.id_lot
                    WHERE 1=1
                `;

                if (search) {
                    paramCount++;
                    query += ` AND (l.designation ILIKE $${paramCount} OR l.numero_lot ILIKE $${paramCount} OR m.reference ILIKE $${paramCount})`;
                    params.push(`%${search}%`);
                }

                if (id_marche) {
                    paramCount++;
                    query += ` AND l.id_marche = $${paramCount}`;
                    params.push(id_marche);
                }

                query += ` GROUP BY l.id_lot, l.id_marche, l.designation, l.numero_lot, l.localisation, m.reference, m.objet`;
            }
        } else {
            // No marche table or no id_marche column, just return lot info
            if (hasNewStruct) {
                query = `
                    SELECT l.id_lot, ${hasIdMarcheCol ? 'l.id_marche,' : ''} l.nom_lot, l.ref_lot, l.prefixe,
                           COUNT(la.id_lot_article) as nombre_articles
                    FROM lot l
                    LEFT JOIN ligne_article_lot la ON l.id_lot = la.id_lot
                    WHERE 1=1
                `;

                if (search) {
                    paramCount++;
                    query += ` AND (l.nom_lot ILIKE $${paramCount} OR l.ref_lot ILIKE $${paramCount})`;
                    params.push(`%${search}%`);
                }

                if (id_marche && hasIdMarcheCol) {
                    paramCount++;
                    query += ` AND l.id_marche = $${paramCount}`;
                    params.push(id_marche);
                }

                query += ` GROUP BY l.id_lot${hasIdMarcheCol ? ', l.id_marche' : ''}, l.nom_lot, l.ref_lot, l.prefixe`;
            } else {
                query = `
                    SELECT l.id_lot, ${hasIdMarcheCol ? 'l.id_marche,' : ''}
                           l.designation as nom_lot,
                           l.numero_lot as ref_lot,
                           l.localisation as prefixe,
                           COUNT(la.id_lot_article) as nombre_articles
                    FROM lot l
                    LEFT JOIN lot_article la ON l.id_lot = la.id_lot
                    WHERE 1=1
                `;

                if (search) {
                    paramCount++;
                    query += ` AND (l.designation ILIKE $${paramCount} OR l.numero_lot ILIKE $${paramCount})`;
                    params.push(`%${search}%`);
                }

                if (id_marche && hasIdMarcheCol) {
                    paramCount++;
                    query += ` AND l.id_marche = $${paramCount}`;
                    params.push(id_marche);
                }

                query += ` GROUP BY l.id_lot${hasIdMarcheCol ? ', l.id_marche' : ''}, l.designation, l.numero_lot, l.localisation`;
            }
        }

        query += ` ORDER BY ${hasCreatedAtCol ? 'l.created_at' : 'l.id_lot'} DESC`;

        try {
            const { rows } = await pool.query(query, params);
            res.json(rows);
        } catch (queryError) {
            // If the complex query fails, try a simple fallback
            logger.warn('Complex query failed, trying simple fallback', { error: queryError.message });

            const simpleQuery = hasNewStruct ?
                `SELECT id_lot${hasIdMarcheCol ? ', id_marche' : ''}, nom_lot, ref_lot, prefixe FROM lot ORDER BY id_lot DESC` :
                `SELECT id_lot${hasIdMarcheCol ? ', id_marche' : ''}, designation as nom_lot, numero_lot as ref_lot, localisation as prefixe FROM lot ORDER BY id_lot DESC`;

            const { rows: simpleRows } = await pool.query(simpleQuery);
            res.json(simpleRows);
        }
    } catch (error) {
        logger.error('Erreur lors de la récupération des lots existants', { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Copy an existing lot composition to create a new lot
 */
exports.copyLot = async (req, res) => {
    const { sourceLotId } = req.params;
    const { id_doc, nom_lot, prefixe } = req.body;

    // id_doc is optional now - lots can exist independently
    if (!nom_lot || !prefixe) {
        return res.status(400).json({ error: 'Champs requis manquants (nom_lot, prefixe)' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Check if id_marche column exists and if marche reference is needed
        const lotColumns = await client.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'lot' AND column_name IN ('id_marche', 'nom_lot', 'designation')
        `);

        const hasIdMarcheCopy = lotColumns.rows.some(r => r.column_name === 'id_marche');
        const hasNewStructCopy = lotColumns.rows.some(r => r.column_name === 'nom_lot');

        // Check if a lot with the same name already exists for this marché
        let existingLotQuery;
        let existingLotParams;

        if (hasNewStructCopy) {
            if (hasIdMarcheCopy && id_doc) {
                // Check for existing lot with same name for this marché
                existingLotQuery = `SELECT * FROM lot WHERE id_marche = $1 AND nom_lot = $2`;
                existingLotParams = [id_doc, nom_lot];
            } else {
                // Check for existing lot with same name globally
                existingLotQuery = `SELECT * FROM lot WHERE nom_lot = $1`;
                existingLotParams = [nom_lot];
            }
        } else {
            if (hasIdMarcheCopy && id_doc) {
                // Check for existing lot with same designation for this marché
                existingLotQuery = `SELECT * FROM lot WHERE id_marche = $1 AND designation = $2`;
                existingLotParams = [id_doc, nom_lot];
            } else {
                // Check for existing lot with same designation globally
                existingLotQuery = `SELECT * FROM lot WHERE designation = $1`;
                existingLotParams = [nom_lot];
            }
        }

        const existingLot = await client.query(existingLotQuery, existingLotParams);

        if (existingLot.rows.length > 0) {
            // Return the existing lot instead of creating a duplicate
            const existingLotData = existingLot.rows[0];

            // Map to expected format for response
            let result;
            if (hasNewStructCopy) {
                result = existingLotData;
            } else {
                // Map old structure to new format
                result = {
                    ...existingLotData,
                    nom_lot: existingLotData.designation,
                    ref_lot: existingLotData.numero_lot,
                    prefixe: existingLotData.localisation
                };
            }

            await client.query('ROLLBACK');
            return res.status(200).json({
                message: 'Un lot avec ce nom existe déjà pour ce marché',
                lot: result,
                existing: true
            });
        }

        let ref_lot;
        if (hasIdMarcheCopy && id_doc) {
            // Get marche reference if id_marche column exists and id_doc is provided
            const marcheRes = await client.query('SELECT reference FROM marche_unified WHERE id = $1', [id_doc]);
            if (marcheRes.rows.length === 0) return res.status(404).json({ error: 'Marché introuvable' });
            const reference = marcheRes.rows[0].reference;
            ref_lot = `${prefixe}${reference}`;
        } else {
            // Generate ref_lot without marche reference
            ref_lot = `${prefixe}1`; // Default, will be updated with proper numbering below
        }

        // Use the already determined structure
        const hasNewStructure = hasNewStructCopy;

        let newLotResult;
        if (hasNewStructure) {
            // Generate proper ref_lot if not already done
            if (ref_lot === `${prefixe}1`) {
                // Find the next available number
                const existingLotsRes = await client.query(
                    "SELECT ref_lot FROM lot WHERE ref_lot LIKE $1 ORDER BY ref_lot DESC LIMIT 1",
                    [`${prefixe}%`]
                );

                if (existingLotsRes.rows.length > 0) {
                    const lastRef = existingLotsRes.rows[0].ref_lot;
                    const numPart = lastRef.replace(prefixe, '');
                    const nextNum = (parseInt(numPart) || 0) + 1;
                    ref_lot = `${prefixe}${nextNum}`;
                }
            }

            // Insert with or without id_marche
            if (hasIdMarcheCopy) {
                const insertRes = await client.query(
                    `INSERT INTO lot (id_marche, nom_lot, prefixe, ref_lot)
                     VALUES ($1, $2, $3, $4) RETURNING *`,
                    [id_doc || null, nom_lot, prefixe, ref_lot]
                );
                newLotResult = insertRes.rows[0];
            } else {
                const insertRes = await client.query(
                    `INSERT INTO lot (nom_lot, prefixe, ref_lot)
                     VALUES ($1, $2, $3) RETURNING *`,
                    [nom_lot, prefixe, ref_lot]
                );
                newLotResult = insertRes.rows[0];
            }
        } else {
            // Old structure - generate unique numero_lot
            let numero_lot;
            if (hasIdMarcheCopy && id_doc) {
                // Find the next available number for this marche
                const existingLotsRes = await client.query(
                    'SELECT numero_lot FROM lot WHERE id_marche = $1 ORDER BY numero_lot DESC LIMIT 1',
                    [id_doc]
                );

                if (existingLotsRes.rows.length > 0) {
                    // Increment the last number
                    const lastNumero = existingLotsRes.rows[0].numero_lot;
                    const numPart = parseInt(lastNumero.replace(/^\D+/g, '')) || 0;
                    numero_lot = `${prefixe}${(numPart + 1).toString().padStart(2, '0')}`;
                } else {
                    // First lot for this marche
                    numero_lot = `${prefixe}01`;
                }
            } else {
                // No marche association - generate sequential number
                const existingLotsRes = await client.query(
                    'SELECT numero_lot FROM lot ORDER BY numero_lot DESC LIMIT 1'
                );

                if (existingLotsRes.rows.length > 0) {
                    const lastNumero = existingLotsRes.rows[0].numero_lot;
                    const numPart = parseInt(lastNumero.replace(/^\D+/g, '')) || 0;
                    numero_lot = `${prefixe}${(numPart + 1).toString().padStart(2, '0')}`;
                } else {
                    numero_lot = `${prefixe}01`;
                }
            }

            // Insert with or without id_marche
            if (hasIdMarcheCopy) {
                const insertRes = await client.query(
                    `INSERT INTO lot (id_marche, designation, numero_lot, localisation)
                     VALUES ($1, $2, $3, $4) RETURNING *`,
                    [id_doc || null, nom_lot, numero_lot, prefixe]
                );
                // Map to expected format
                newLotResult = {
                    ...insertRes.rows[0],
                    nom_lot: insertRes.rows[0].designation,
                    ref_lot: insertRes.rows[0].numero_lot,
                    prefixe: insertRes.rows[0].localisation
                };
            } else {
                const insertRes = await client.query(
                    `INSERT INTO lot (designation, numero_lot, localisation)
                     VALUES ($1, $2, $3) RETURNING *`,
                    [nom_lot, numero_lot, prefixe]
                );
                // Map to expected format
                newLotResult = {
                    ...insertRes.rows[0],
                    nom_lot: insertRes.rows[0].designation,
                    ref_lot: insertRes.rows[0].numero_lot,
                    prefixe: insertRes.rows[0].localisation
                };
            }
        }

        // Now copy the articles from the source lot
        // Check which table structure the source lot uses
        const ligneCheck = await client.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema='public' AND table_name='ligne_article_lot'
        `);

        const hasLigneTable = ligneCheck.rows.length > 0;

        // Check if source lot has articles in ligne_article_lot
        let sourceArticles = [];
        if (hasLigneTable) {
            const ligneArticles = await client.query(
                'SELECT codart, quantite, prix_unitaire FROM ligne_article_lot WHERE id_lot = $1',
                [sourceLotId]
            );
            if (ligneArticles.rows.length > 0) {
                sourceArticles = ligneArticles.rows;
            }
        }

        // If no articles in ligne_article_lot, check lot_article
        if (sourceArticles.length === 0) {
            const oldArticles = await client.query(
                'SELECT codart, qte_globale as quantite, prix_unitaire FROM lot_article WHERE id_lot = $1',
                [sourceLotId]
            );
            sourceArticles = oldArticles.rows;
        }

        // Copy articles to the new lot (use the same structure as the target lot)
        if (hasLigneTable) {
            // Copy to ligne_article_lot
            for (const article of sourceArticles) {
                await client.query(
                    `INSERT INTO ligne_article_lot (id_lot, codart, quantite, prix_unitaire)
              VALUES ($1, $2, $3, $4)`,
                    [newLotResult.id_lot, article.codart, article.quantite, article.prix_unitaire]
                );
            }

            // Copy beneficiary allocations
            const sourceAllocations = await client.query(`
                SELECT lab.codart, lab.id_benef, lab.quantite_benef
                FROM ligne_article_beneficiaire lab
                JOIN ligne_article_lot lal ON lab.id_ligne = lal.id_ligne
                WHERE lal.id_lot = $1
            `, [sourceLotId]);

            for (const allocation of sourceAllocations.rows) {
                // Find the new ligne ID
                const newLigneRes = await client.query(
                    'SELECT id_ligne FROM ligne_article_lot WHERE id_lot = $1 AND codart = $2',
                    [newLotResult.id_lot, allocation.codart]
                );

                if (newLigneRes.rows.length > 0) {
                    await client.query(
                        `INSERT INTO ligne_article_beneficiaire (id_ligne, id_benef, quantite_benef)
                      VALUES ($1, $2, $3)`,
                        [newLigneRes.rows[0].id_ligne, allocation.id_benef, allocation.quantite_benef]
                    );
                }
            }
        } else {
            // Copy to old structure (lot_article and lot_article_benef)
            for (const article of sourceArticles) {
                await client.query(
                    `INSERT INTO lot_article (id_lot, codart, qte_globale, prix_unitaire)
              VALUES ($1, $2, $3, $4)`,
                    [newLotResult.id_lot, article.codart, article.quantite, article.prix_unitaire]
                );
            }

            // Copy beneficiary allocations
            const sourceAllocations = await client.query(`
                SELECT lab.codart, lab.id_beneficiaire, lab.qte_affectee as quantite_benef
                FROM lot_article_benef lab
                JOIN lot_article la ON lab.id_lot_article = la.id_lot_article
                WHERE la.id_lot = $1
            `, [sourceLotId]);

            for (const allocation of sourceAllocations.rows) {
                // Find the new lot_article ID
                const newArticleRes = await client.query(
                    'SELECT id_lot_article FROM lot_article WHERE id_lot = $1 AND codart = $2',
                    [newLotResult.id_lot, allocation.codart]
                );

                if (newArticleRes.rows.length > 0) {
                    await client.query(
                        `INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
                      VALUES ($1, $2, $3)`,
                        [newArticleRes.rows[0].id_lot_article, allocation.id_beneficiaire, allocation.quantite_benef]
                    );
                }
            }
        }

        await client.query('COMMIT');
        res.status(201).json(newLotResult);

    } catch (error) {
        await client.query('ROLLBACK');
        logger.error(`Erreur copie lot ${sourceLotId}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur lors de la copie du lot' });
    } finally {
        client.release();
    }
};

/**
 * Create a new Lot
 */
exports.createLot = async (req, res) => {
    const { id_doc, nom_lot, prefixe } = req.body;

    // id_doc is optional now - lots can exist independently
    if (!nom_lot || !prefixe) {
        return res.status(400).json({ error: 'Champs requis manquants (nom_lot, prefixe)' });
    }

    try {
        // Check which structure exists and what columns are available
        const columnCheck = await pool.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'lot'
            AND column_name IN ('nom_lot', 'designation', 'ref_lot', 'numero_lot', 'id_marche')
        `);

        const hasNewStructure = columnCheck.rows.some(r => r.column_name === 'nom_lot');
        const hasIdMarche = columnCheck.rows.some(r => r.column_name === 'id_marche');

        // Check if a lot with the same name already exists for this marché
        let existingLotQuery;
        let existingLotParams;

        if (hasNewStructure) {
            if (hasIdMarche && id_doc) {
                // Check for existing lot with same name for this marché
                existingLotQuery = `SELECT * FROM lot WHERE id_marche = $1 AND nom_lot = $2`;
                existingLotParams = [id_doc, nom_lot];
            } else {
                // Check for existing lot with same name globally
                existingLotQuery = `SELECT * FROM lot WHERE nom_lot = $1`;
                existingLotParams = [nom_lot];
            }
        } else {
            if (hasIdMarche && id_doc) {
                // Check for existing lot with same designation for this marché
                existingLotQuery = `SELECT * FROM lot WHERE id_marche = $1 AND designation = $2`;
                existingLotParams = [id_doc, nom_lot];
            } else {
                // Check for existing lot with same designation globally
                existingLotQuery = `SELECT * FROM lot WHERE designation = $1`;
                existingLotParams = [nom_lot];
            }
        }

        const existingLot = await pool.query(existingLotQuery, existingLotParams);

        if (existingLot.rows.length > 0) {
            // Return the existing lot instead of creating a duplicate
            const existingLotData = existingLot.rows[0];

            // Map to expected format for response
            let result;
            if (hasNewStructure) {
                result = existingLotData;
            } else {
                // Map old structure to new format
                result = {
                    ...existingLotData,
                    nom_lot: existingLotData.designation,
                    ref_lot: existingLotData.numero_lot,
                    prefixe: existingLotData.localisation
                };
            }

            return res.status(200).json({
                message: 'Un lot avec ce nom existe déjà pour ce marché',
                lot: result,
                existing: true
            });
        }

        // No existing lot found, proceed with creation
        let result;
        if (hasNewStructure) {
            // New structure - generate unique ref_lot
            let ref_lot;
            if (hasIdMarche && id_doc) {
                // Find the next available number for this marche and prefix
                const existingLotsRes = await pool.query(
                    "SELECT ref_lot FROM lot WHERE id_marche = $1 AND ref_lot LIKE $2 ORDER BY ref_lot DESC LIMIT 1",
                    [id_doc, `${prefixe}%`]
                );

                if (existingLotsRes.rows.length > 0) {
                    // Increment the last number
                    const lastRef = existingLotsRes.rows[0].ref_lot;
                    const baseRef = prefixe;
                    const numPart = lastRef.replace(baseRef, '');
                    const nextNum = (parseInt(numPart) || 0) + 1;
                    ref_lot = `${baseRef}${nextNum}`;
                } else {
                    // First lot with this prefix
                    ref_lot = `${prefixe}1`;
                }
            } else {
                // No marche association - just use prefix with sequential number
                const existingLotsRes = await pool.query(
                    "SELECT ref_lot FROM lot WHERE ref_lot LIKE $1 ORDER BY ref_lot DESC LIMIT 1",
                    [`${prefixe}%`]
                );

                if (existingLotsRes.rows.length > 0) {
                    const lastRef = existingLotsRes.rows[0].ref_lot;
                    const numPart = lastRef.replace(prefixe, '');
                    const nextNum = (parseInt(numPart) || 0) + 1;
                    ref_lot = `${prefixe}${nextNum}`;
                } else {
                    ref_lot = `${prefixe}1`;
                }
            }

            // Insert with or without id_marche
            if (hasIdMarche) {
                const insertRes = await pool.query(
                    `INSERT INTO lot (id_marche, nom_lot, prefixe, ref_lot)
                     VALUES ($1, $2, $3, $4) RETURNING *`,
                    [id_doc || null, nom_lot, prefixe, ref_lot]
                );
                result = insertRes.rows[0];
            } else {
                const insertRes = await pool.query(
                    `INSERT INTO lot (nom_lot, prefixe, ref_lot)
                     VALUES ($1, $2, $3) RETURNING *`,
                    [nom_lot, prefixe, ref_lot]
                );
                result = insertRes.rows[0];
            }
        } else {
            // Old structure - generate unique numero_lot
            let numero_lot;
            if (hasIdMarche && id_doc) {
                // Find the next available number for this marche
                const existingLotsRes = await pool.query(
                    'SELECT numero_lot FROM lot WHERE id_marche = $1 ORDER BY numero_lot DESC LIMIT 1',
                    [id_doc]
                );

                if (existingLotsRes.rows.length > 0) {
                    // Increment the last number
                    const lastNumero = existingLotsRes.rows[0].numero_lot;
                    const numPart = parseInt(lastNumero.replace(/^\D+/g, '')) || 0;
                    numero_lot = `${prefixe}${(numPart + 1).toString().padStart(2, '0')}`;
                } else {
                    // First lot for this marche
                    numero_lot = `${prefixe}01`;
                }
            } else {
                // No marche association
                const existingLotsRes = await pool.query(
                    'SELECT numero_lot FROM lot ORDER BY numero_lot DESC LIMIT 1'
                );

                if (existingLotsRes.rows.length > 0) {
                    const lastNumero = existingLotsRes.rows[0].numero_lot;
                    const numPart = parseInt(lastNumero.replace(/^\D+/g, '')) || 0;
                    numero_lot = `${prefixe}${(numPart + 1).toString().padStart(2, '0')}`;
                } else {
                    numero_lot = `${prefixe}01`;
                }
            }

            // Insert with or without id_marche
            if (hasIdMarche) {
                const insertRes = await pool.query(
                    `INSERT INTO lot (id_marche, designation, numero_lot, localisation)
                     VALUES ($1, $2, $3, $4) RETURNING *`,
                    [id_doc || null, nom_lot, numero_lot, prefixe]
                );
                // Map to expected format
                result = {
                    ...insertRes.rows[0],
                    nom_lot: insertRes.rows[0].designation,
                    ref_lot: insertRes.rows[0].numero_lot,
                    prefixe: insertRes.rows[0].localisation
                };
            } else {
                const insertRes = await pool.query(
                    `INSERT INTO lot (designation, numero_lot, localisation)
                     VALUES ($1, $2, $3) RETURNING *`,
                    [nom_lot, numero_lot, prefixe]
                );
                // Map to expected format
                result = {
                    ...insertRes.rows[0],
                    nom_lot: insertRes.rows[0].designation,
                    ref_lot: insertRes.rows[0].numero_lot,
                    prefixe: insertRes.rows[0].localisation
                };
            }
        }

        res.status(201).json(result);
    } catch (error) {
        logger.error('Erreur création lot', { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get Lots for a Marche
 */
exports.getLotsByMarche = async (req, res) => {
    const { id } = req.params;
    try {
        // Vérifier quelle structure existe
        const columnCheck = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'lot' 
            AND column_name IN ('nom_lot', 'designation')
        `);
        
        const hasNewStructure = columnCheck.rows.some(r => r.column_name === 'nom_lot');
        
        let query;
        if (hasNewStructure) {
            query = 'SELECT * FROM lot WHERE id_marche = $1 ORDER BY id_lot';
        } else {
            query = `
                SELECT id_lot, id_marche, 
                       designation as nom_lot, 
                       numero_lot as ref_lot,
                       localisation as prefixe,
                       montant_lot, observation, created_at, updated_at
                FROM lot 
                WHERE id_marche = $1 
                ORDER BY id_lot
            `;
        }
        
        const { rows } = await pool.query(query, [id]);
        res.json(rows);
    } catch (error) {
        logger.error(`Erreur récupération lots marché ${id}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get Articles of a Lot (with repartition)
 */
exports.getLotArticles = async (req, res) => {
    const { id } = req.params; // id_lot
    try {
        // Check if we have the new structure with ligne_article_lot table
        const ligneCheck = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema='public' AND table_name='ligne_article_lot'
        `);

        let articles = [];

        if (ligneCheck.rows.length > 0) {
            // New structure: use ligne_article_lot table
            const articlesQuery = `
                SELECT lal.id_ligne, lal.codart, lal.quantite as qte_globale, lal.prix_unitaire as prix,
                       a.designation, a.unite
                FROM ligne_article_lot lal
                LEFT JOIN article a ON lal.codart = a.codart
                WHERE lal.id_lot = $1
                ORDER BY lal.id_ligne
            `;
            const { rows } = await pool.query(articlesQuery, [id]);
            articles = rows.map(row => ({
                ...row,
                id_lot_article: row.id_ligne // Map for frontend compatibility
            }));
        } else {
            // Old structure: check lot_article table
            const columnCheck = await pool.query(`
                SELECT column_name
                FROM information_schema.columns
                WHERE table_name = 'lot_article'
                AND column_name IN ('id_m_bc', 'codart')
            `);

            const hasIdMb = columnCheck.rows.some(r => r.column_name === 'id_m_bc');

            if (hasIdMb) {
                // Use article_marche_bcm
                const articlesQuery = `
                    SELECT la.id_lot_article, la.id_m_bc, la.qte_globale,
                           amb.codart, amb.prix, amb.unite,
                           a.designation
                    FROM lot_article la
                    LEFT JOIN article_marche_bcm amb ON la.id_m_bc = amb.id_m_bc
                    LEFT JOIN article a ON amb.codart = a.codart
                    WHERE la.id_lot = $1
                    ORDER BY la.id_lot_article
                `;
                const { rows } = await pool.query(articlesQuery, [id]);
                articles = rows;
            } else {
                // Direct codart
                const oldQuery = `
                    SELECT la.id_lot_article, la.codart, la.qte_globale, la.prix_unitaire as prix,
                           a.designation, a.unite
                    FROM lot_article la
                    LEFT JOIN article a ON la.codart = a.codart
                    WHERE la.id_lot = $1
                    ORDER BY la.id_lot_article
                `;
                const { rows } = await pool.query(oldQuery, [id]);
                articles = rows;
            }
        }

        // For each article, get repartition
        for (const art of articles) {
            try {
                // Check which beneficiary table structure exists
                const benefCheck = await pool.query(`
                    SELECT table_name
                    FROM information_schema.tables
                    WHERE table_schema='public' AND table_name IN ('ligne_article_beneficiaire', 'lot_article_benef')
                `);

                let repQuery;
                if (benefCheck.rows.some(r => r.table_name === 'ligne_article_beneficiaire')) {
                    // New structure
                    repQuery = `
                        SELECT lab.id_benef, lab.quantite_benef as qte, b.beneficiaire as nom, b.codbeni
                        FROM ligne_article_beneficiaire lab
                        JOIN beneficiaire b ON lab.id_benef = b.codbeni
                        WHERE lab.id_ligne = $1
                        ORDER BY b.beneficiaire
                    `;
                } else {
                    // Old structure
                    repQuery = `
                        SELECT lab.id_beneficiaire, lab.qte_affectee as qte, b.beneficiaire as nom, b.codbeni
                        FROM lot_article_benef lab
                        JOIN beneficiaire b ON lab.id_beneficiaire = b.codbeni
                        WHERE lab.id_lot_article = $1
                        ORDER BY b.beneficiaire
                    `;
                }

                try {
                    const { rows: reps } = await pool.query(repQuery, [art.id_lot_article || art.id_ligne]);
                    art.repartition = reps.map(r => ({
                        id_beneficiaire: r.id_beneficiaire || r.id_benef,
                        nom: r.nom,
                        qte: parseFloat(r.qte || 0)
                    }));
                } catch (repError) {
                    logger.warn(`Erreur récupération répartition article ${art.id_lot_article || art.id_ligne}`, { error: repError.message });
                    art.repartition = [];
                }
            } catch (err) {
                logger.warn(`Erreur récupération répartition article ${art.id_lot_article || art.id_ligne}`, { error: err.message });
                art.repartition = [];
            }

            // Ensure proper numeric parsing for all price and quantity fields
            art.prix_unitaire = parseFloat(art.prix || art.prix_unitaire || 0) || 0;
            art.qte_globale = parseFloat(art.qte_globale || art.quantite || 0) || 0;

            // Also ensure the montant_article_lot is calculated correctly
            art.montant_article_lot = art.qte_globale * art.prix_unitaire;
        }

        res.json(articles);
    } catch (error) {
        logger.error(`Erreur récupération articles lot ${id}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Save Articles for a Lot (Full Replace/Update)
 */
exports.saveLotArticles = async (req, res) => {
    const { id } = req.params; // id_lot
    const { articles } = req.body; // Array of { codart, qte_globale, prix_unitaire, repartition: [{ id_beneficiaire, qte }] }

    console.log('saveLotArticles called with:', { id, body: req.body });

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Validate and clean article data
        const cleanedArticles = articles.map(art => ({
            codart: art.codart,
            qte_globale: art.qte_globale ? parseFloat(art.qte_globale) : 0,
            prix_unitaire: art.prix_unitaire ? parseFloat(art.prix_unitaire) : (art.prix ? parseFloat(art.prix) : 0),
            repartition: art.repartition || []
        })).filter(art => art.codart && art.qte_globale > 0);

        // Use the current structure: lot_article with id_m_bc and lot_article_benef
        await client.query('DELETE FROM lot_article WHERE id_lot = $1', [id]);

        // Get marche id from the lot
        const lotMarcheCheck = await client.query(
            'SELECT id_marche FROM lot WHERE id_lot = $1',
            [id]
        );

        if (lotMarcheCheck.rows.length === 0) {
            throw new Error('Lot non trouvé');
        }

        const id_marche = lotMarcheCheck.rows[0].id_marche;

        for (const art of cleanedArticles) {
            // Get id_m_bc from article_marche_bcm for this article
            const ambCheck = await client.query(
                'SELECT id_m_bc FROM article_marche_bcm WHERE codart = $1 AND id_marche = $2',
                [art.codart, id_marche]
            );

            if (ambCheck.rows.length === 0) {
                logger.warn(`Article ${art.codart} not found in article_marche_bcm for marche ${id_marche}, skipping`);
                continue;
            }

            const id_m_bc = ambCheck.rows[0].id_m_bc;

            // Insert lot_article with id_m_bc
            const laRes = await client.query(
                `INSERT INTO lot_article (id_lot, id_m_bc, qte_globale)
         VALUES ($1, $2, $3) RETURNING id_lot_article`,
                [id, id_m_bc, art.qte_globale]
            );
            const id_lot_article = laRes.rows[0].id_lot_article;

            // Insert repartitions
            if (art.repartition && art.repartition.length > 0) {
                for (const rep of art.repartition) {
                    if (rep.id_beneficiaire && rep.qte && parseFloat(rep.qte) > 0) {
                        // Check if beneficiary exists
                        const benefCheck = await client.query(
                            'SELECT codbeni FROM beneficiaire WHERE codbeni = $1',
                            [rep.id_beneficiaire]
                        );

                        if (benefCheck.rows.length > 0) {
                            await client.query(
                                `INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
                       VALUES ($1, $2, $3)`,
                                [id_lot_article, rep.id_beneficiaire, parseFloat(rep.qte)]
                            );
                        } else {
                            logger.warn(`Bénéficiaire ${rep.id_beneficiaire} non trouvé, ignoré`);
                        }
                    }
                }
            }
        }

        await client.query('COMMIT');
        res.json({ success: true });
    } catch (error) {
        await client.query('ROLLBACK');
        logger.error(`Erreur sauvegarde articles lot ${id}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    } finally {
        client.release();
    }
};

/**
 * Get Beneficiaries allocated to a Lot (lot-level allocations)
 */
exports.getLotBeneficiaries = async (req, res) => {
    const { id } = req.params; // id_lot

    try {
        const query = `
            SELECT lb.id_lot_beneficiaire, lb.id_beneficiaire, lb.quantite_totale, lb.montant_total,
                   b.beneficiaire as nom_beneficiaire
            FROM lot_beneficiaire lb
            JOIN beneficiaire b ON lb.id_beneficiaire = b.codbeni
            WHERE lb.id_lot = $1
            ORDER BY b.beneficiaire
        `;

        const { rows } = await pool.query(query, [id]);
        res.json(rows);
    } catch (error) {
        logger.error(`Erreur récupération bénéficiaires lot ${id}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Save/Update Beneficiaries for a Lot (lot-level allocations)
 */
exports.saveLotBeneficiaries = async (req, res) => {
    const { id } = req.params; // id_lot
    const { beneficiaries } = req.body; // Array of { id_beneficiaire, quantite_totale, montant_total }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Validate input
        if (!Array.isArray(beneficiaries)) {
            return res.status(400).json({ error: 'Les bénéficiaires doivent être un tableau' });
        }

        // Clean and validate beneficiary data
        const cleanedBeneficiaries = beneficiaries
            .filter(benef => benef.id_beneficiaire && (benef.quantite_totale > 0 || benef.montant_total > 0))
            .map(benef => ({
                id_beneficiaire: benef.id_beneficiaire,
                quantite_totale: parseFloat(benef.quantite_totale || 0),
                montant_total: parseFloat(benef.montant_total || 0)
            }));

        // Check if lot exists
        const lotCheck = await client.query('SELECT id_lot FROM lot WHERE id_lot = $1', [id]);
        if (lotCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Lot non trouvé' });
        }

        // Delete existing allocations for this lot
        await client.query('DELETE FROM lot_beneficiaire WHERE id_lot = $1', [id]);

        // Insert new allocations
        for (const benef of cleanedBeneficiaries) {
            // Verify beneficiary exists
            const benefCheck = await client.query(
                'SELECT codbeni FROM beneficiaire WHERE codbeni = $1',
                [benef.id_beneficiaire]
            );

            if (benefCheck.rows.length === 0) {
                logger.warn(`Bénéficiaire ${benef.id_beneficiaire} non trouvé, ignoré`);
                continue;
            }

            await client.query(
                `INSERT INTO lot_beneficiaire (id_lot, id_beneficiaire, quantite_totale, montant_total)
                 VALUES ($1, $2, $3, $4)`,
                [id, benef.id_beneficiaire, benef.quantite_totale, benef.montant_total]
            );
        }

        await client.query('COMMIT');
        res.json({ success: true, message: 'Allocations des bénéficiaires sauvegardées avec succès' });
    } catch (error) {
        await client.query('ROLLBACK');
        logger.error(`Erreur sauvegarde bénéficiaires lot ${id}`, { error: error.message });

        // Check for constraint violations
        if (error.message.includes('dépasse')) {
            return res.status(400).json({
                error: 'Erreur de validation',
                details: error.message
            });
        }

        res.status(500).json({ error: 'Erreur serveur' });
    } finally {
        client.release();
    }
};

