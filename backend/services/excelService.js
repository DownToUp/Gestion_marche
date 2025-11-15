const ExcelJS = require('exceljs');

const generateArticlesExcel = async (articles) => {
	const workbook = new ExcelJS.Workbook();
	const worksheet = workbook.addWorksheet('Articles');

	worksheet.columns = [
		{ header: 'Code', key: 'codart', width: 10 },
		{ header: 'Désignation', key: 'designation', width: 30 },
		{ header: 'Famille', key: 'famille', width: 20 },
		{ header: 'Unité', key: 'unite', width: 15 },
		{ header: 'Prix Unitaire', key: 'pu', width: 15 },
		{ header: 'Emplacement', key: 'emplacement', width: 20 },
		{ header: 'Niveau Réappro.', key: 'niveauReaprovisi', width: 18 },
	];

	articles.forEach(article => {
		worksheet.addRow({
			codart: article.codart,
			designation: article.designation,
			famille: article.famille,
			unite: article.unite,
			pu: article.pu,
			emplacement: article.emplacement,
			niveauReaprovisi: article.niveauReaprovisi || article["niveauReaprovisi"]
		});
	});

	return await workbook.xlsx.writeBuffer();
};

module.exports = { generateArticlesExcel };
