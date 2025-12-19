# Script de démarrage de l'application
# Usage: .\start-app.ps1

Write-Host "=== Démarrage de l'Application Gestion de Marchés ===" -ForegroundColor Green
Write-Host ""

# Vérifier si Node.js est installé
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Node.js n'est pas installé ou n'est pas dans le PATH" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Node.js trouvé: $(node --version)" -ForegroundColor Green
Write-Host ""

# Vérifier les dépendances backend
Write-Host "Vérification des dépendances backend..." -ForegroundColor Yellow
if (-not (Test-Path "backend\node_modules")) {
    Write-Host "Installation des dépendances backend..." -ForegroundColor Yellow
    Set-Location backend
    npm install
    Set-Location ..
}

# Vérifier les dépendances frontend
Write-Host "Vérification des dépendances frontend..." -ForegroundColor Yellow
if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Installation des dépendances frontend..." -ForegroundColor Yellow
    Set-Location frontend
    npm install
    Set-Location ..
}

Write-Host ""
Write-Host "=== Instructions ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Ouvrez 2 terminaux PowerShell séparés" -ForegroundColor White
Write-Host ""
Write-Host "2. Terminal 1 - Backend:" -ForegroundColor Yellow
Write-Host "   cd backend" -ForegroundColor Gray
Write-Host "   npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Terminal 2 - Frontend:" -ForegroundColor Yellow
Write-Host "   cd frontend" -ForegroundColor Gray
Write-Host "   npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Ouvrez http://localhost:3000 dans votre navigateur" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  IMPORTANT: Assurez-vous d'avoir exécuté les migrations SQL avant de démarrer!" -ForegroundColor Red
Write-Host "   Voir GUIDE_TEST.md pour les instructions" -ForegroundColor Gray
Write-Host ""

# Demander si l'utilisateur veut démarrer maintenant
$response = Read-Host "Voulez-vous démarrer le backend maintenant? (O/N)"
if ($response -eq "O" -or $response -eq "o") {
    Write-Host ""
    Write-Host "Démarrage du backend..." -ForegroundColor Green
    Set-Location backend
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm start"
    Set-Location ..
    Write-Host "✅ Backend démarré dans un nouveau terminal" -ForegroundColor Green
    Write-Host ""
    Write-Host "Démarrez le frontend manuellement dans un autre terminal avec:" -ForegroundColor Yellow
    Write-Host "   cd frontend" -ForegroundColor Gray
    Write-Host "   npm start" -ForegroundColor Gray
}



