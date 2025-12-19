import axios from './axiosConfig';

const PowerBIService = {
    // Configuration Power BI
    config: {
        reportId: process.env.REACT_APP_POWERBI_REPORT_ID || "YOUR_REPORT_ID",
        groupId: process.env.REACT_APP_POWERBI_GROUP_ID || "YOUR_GROUP_ID",
        embedUrl: process.env.REACT_APP_POWERBI_EMBED_URL || "",
        accessToken: process.env.REACT_APP_POWERBI_ACCESS_TOKEN || ""
    },

    // Obtenir le token d'accès Power BI
    async getAccessToken() {
        try {
            // Dans un environnement réel, vous feriez un appel à votre backend
            // qui gère l'authentification avec Azure AD / Power BI Service
            const response = await axios.post('/api/powerbi/token');
            return response.data.access_token;
        } catch (error) {
            console.error('Erreur lors de la récupération du token Power BI:', error);
            throw error;
        }
    },

    // Obtenir les détails du rapport
    async getReportDetails(reportId) {
        try {
            const response = await axios.get(`/api/powerbi/reports/${reportId}`);
            return response.data;
        } catch (error) {
            console.error('Erreur lors de la récupération des détails du rapport:', error);
            throw error;
        }
    },

    // Générer l'URL d'embed
    generateEmbedUrl(reportId, groupId) {
        return `https://app.powerbi.com/reportEmbed?reportId=${reportId}&groupId=${groupId}`;
    },

    // Vérifier si Power BI est configuré
    isConfigured() {
        return this.config.reportId !== "YOUR_REPORT_ID" &&
               this.config.groupId !== "YOUR_GROUP_ID" &&
               this.config.accessToken !== "";
    },

    // Obtenir la configuration
    getConfig() {
        return { ...this.config };
    },

    // Mettre à jour la configuration
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        // Dans un environnement réel, sauvegarder dans localStorage ou envoyer au backend
        localStorage.setItem('powerbi_config', JSON.stringify(this.config));
    },

    // Charger la configuration depuis localStorage
    loadConfig() {
        const saved = localStorage.getItem('powerbi_config');
        if (saved) {
            try {
                this.config = { ...this.config, ...JSON.parse(saved) };
            } catch (error) {
                console.error('Erreur lors du chargement de la config Power BI:', error);
            }
        }
    }
};

// Charger la configuration au démarrage
PowerBIService.loadConfig();

export default PowerBIService;