const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

/**
 * Exporter des données vers un fichier Excel
 * @param {Array} data - Tableau d'objets contenant les données
 * @param {Array} columns - Configuration des colonnes [{header: 'Nom', key: 'nom', width: 30}]
 * @param {String} sheetName - Nom de la feuille Excel
 * @param {String} fileName - Nom du fichier (sans extension)
 * @returns {Promise<Buffer>} - Buffer du fichier Excel
 */
async function exportToExcel(data, columns, sheetName = 'Données', fileName = 'export') {
    try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet(sheetName);

        // Définir les colonnes
        worksheet.columns = columns;

        // Style du header
        worksheet.getRow(1).font = { bold: true, size: 12 };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4F81BD' }
        };
        worksheet.getRow(1).font.color = { argb: 'FFFFFFFF' };

        // Ajouter les données
        data.forEach(item => {
            worksheet.addRow(item);
        });

        // Auto-fit colonnes (approximatif)
        worksheet.columns.forEach(column => {
            if (!column.width) {
                column.width = 20;
            }
        });

        // Générer le buffer
        const buffer = await workbook.xlsx.writeBuffer();
        return buffer;
    } catch (error) {
        console.error('Erreur exportToExcel:', error);
        throw error;
    }
}

module.exports = { exportToExcel };
