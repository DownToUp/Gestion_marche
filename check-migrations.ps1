# Script pour vérifier et exécuter les migrations SQL
# Usage: .\check-migrations.ps1

Write-Host "=== Vérification des Migrations SQL ===" -ForegroundColor Green
Write-Host ""

$migrations = @(
    "005_create_article_marche_bcm.sql",
    "006_adapt_commande_for_lot_benef.sql",
    "007_adapt_reception_for_lot_benef.sql",
    "008_create_fiche_livraison_table.sql"
)

$allExist = $true

foreach ($migration in $migrations) {
    $path = "backend\migrations\$migration"
    if (Test-Path $path) {
        Write-Host "✅ $migration" -ForegroundColor Green
    } else {
        Write-Host "❌ $migration - MANQUANT" -ForegroundColor Red
        $allExist = $false
    }
}

Write-Host ""

if ($allExist) {
    Write-Host "✅ Toutes les migrations sont présentes" -ForegroundColor Green
    Write-Host ""
    Write-Host "Pour exécuter les migrations:" -ForegroundColor Yellow
    Write-Host "1. Ouvrez pgAdmin ou psql" -ForegroundColor White
    Write-Host "2. Connectez-vous à la base 'Gestion_marches'" -ForegroundColor White
    Write-Host "3. Exécutez chaque fichier SQL dans l'ordre:" -ForegroundColor White
    Write-Host ""
    foreach ($migration in $migrations) {
        Write-Host "   - backend\migrations\$migration" -ForegroundColor Gray
    }
    Write-Host ""
    Write-Host "OU via psql en ligne de commande:" -ForegroundColor Yellow
    Write-Host ""
    foreach ($migration in $migrations) {
        Write-Host "   psql -U raouf -d Gestion_marches -f backend\migrations\$migration" -ForegroundColor Gray
    }
} else {
    Write-Host "❌ Certaines migrations sont manquantes" -ForegroundColor Red
    Write-Host "Veuillez vérifier les fichiers dans backend\migrations\" -ForegroundColor Yellow
}



