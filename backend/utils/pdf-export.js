const { jsPDF } = require('jspdf');
const jspdfAutotable = require('jspdf-autotable');
const autoTable = jspdfAutotable.default || jspdfAutotable;

/**
 * Exporter des données vers un fichier PDF
 * @param {Array} data - Tableau d'objets contenant les données
 * @param {Array} columns - Configuration des colonnes [{header: 'Nom', dataKey: 'nom'}]
 * @param {String} title - Titre du document
 * @param {String} fileName - Nom du fichier (sans extension)
 * @returns {Buffer} - Buffer du fichier PDF
 */
function exportToPDF(data, columns, title = 'Export de données', fileName = 'export') {
    try {
        console.log('Début export PDF:', { title, rows: data.length });
        const doc = new jsPDF();

        // Titre
        doc.setFontSize(18);
        doc.text(title, 14, 22);

        // Date
        doc.setFontSize(10);
        const date = new Date().toLocaleDateString('fr-FR');
        doc.text(`Généré le ${date}`, 14, 30);

        // Table
        console.log('Génération tableau...');
        autoTable(doc, {
            startY: 40,
            head: [columns.map(col => col.header)],
            body: data.map(row => columns.map(col => row[col.dataKey] || '')),
            styles: {
                fontSize: 9,
                cellPadding: 3
            },
            headStyles: {
                fillColor: [79, 129, 189],
                textColor: 255,
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            }
        });

        // Retourner le buffer
        console.log('Génération buffer...');
        const arrayBuffer = doc.output('arraybuffer');
        const buffer = Buffer.from(arrayBuffer);
        console.log('Export PDF terminé avec succès');
        return buffer;
    } catch (error) {
        console.error('Erreur exportToPDF:', error);
        throw error;
    }
}

module.exports = { exportToPDF };
