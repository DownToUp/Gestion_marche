import React from 'react';
import { Button, ButtonGroup } from 'react-bootstrap';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

const ExportButtons = ({ data, filename, columns }) => {
    const exportToExcel = () => {
        // Préparer les données pour Excel
        const excelData = data.map(row => {
            const obj = {};
            columns.forEach(col => {
                obj[col.label] = row[col.key] || '';
            });
            return obj;
        });

        const ws = XLSX.utils.json_to_sheet(excelData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Data');
        XLSX.writeFile(wb, `${filename}.xlsx`);
    };

    const exportToPDF = () => {
        const doc = new jsPDF();

        // Titre
        doc.setFontSize(16);
        doc.text(filename.toUpperCase(), 14, 15);

        // Préparer les données pour le tableau
        const tableData = data.map(row =>
            columns.map(col => row[col.key] || '')
        );

        // Générer le tableau
        doc.autoTable({
            head: [columns.map(col => col.label)],
            body: tableData,
            startY: 25,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [41, 128, 185] }
        });

        doc.save(`${filename}.pdf`);
    };

    return (
        <ButtonGroup>
            <Button variant="success" size="sm" onClick={exportToExcel}>
                📊 Excel
            </Button>
            <Button variant="danger" size="sm" onClick={exportToPDF}>
                📄 PDF
            </Button>
        </ButtonGroup>
    );
};

export default ExportButtons;
