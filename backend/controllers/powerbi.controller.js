const axios = require('axios');

// Configuration Power BI
const POWERBI_CONFIG = {
    clientId: process.env.POWERBI_CLIENT_ID,
    clientSecret: process.env.POWERBI_CLIENT_SECRET,
    tenantId: process.env.POWERBI_TENANT_ID,
    resource: 'https://analysis.windows.net/powerbi/api'
};

// Obtenir un token d'accès pour Power BI
exports.getAccessToken = async (req, res) => {
    try {
        const tokenEndpoint = `https://login.microsoftonline.com/${POWERBI_CONFIG.tenantId}/oauth2/token`;

        const params = new URLSearchParams();
        params.append('grant_type', 'client_credentials');
        params.append('client_id', POWERBI_CONFIG.clientId);
        params.append('client_secret', POWERBI_CONFIG.clientSecret);
        params.append('resource', POWERBI_CONFIG.resource);

        const response = await axios.post(tokenEndpoint, params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        res.json({
            access_token: response.data.access_token,
            expires_in: response.data.expires_in,
            token_type: response.data.token_type
        });
    } catch (error) {
        console.error('Erreur lors de la récupération du token Power BI:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Erreur lors de la récupération du token Power BI',
            details: error.response?.data || error.message
        });
    }
};

// Obtenir les détails d'un rapport
exports.getReportDetails = async (req, res) => {
    try {
        const { reportId } = req.params;
        const groupId = req.query.groupId || process.env.POWERBI_GROUP_ID;

        // D'abord obtenir le token
        const tokenResponse = await axios.post(
            `https://login.microsoftonline.com/${POWERBI_CONFIG.tenantId}/oauth2/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: POWERBI_CONFIG.clientId,
                client_secret: POWERBI_CONFIG.clientSecret,
                resource: POWERBI_CONFIG.resource
            }),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            }
        );

        const accessToken = tokenResponse.data.access_token;

        // Obtenir les détails du rapport
        const reportResponse = await axios.get(
            `https://api.powerbi.com/v1.0/myorg/groups/${groupId}/reports/${reportId}`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        res.json(reportResponse.data);
    } catch (error) {
        console.error('Erreur lors de la récupération des détails du rapport:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Erreur lors de la récupération des détails du rapport',
            details: error.response?.data || error.message
        });
    }
};

// Obtenir la liste des rapports disponibles
exports.getReports = async (req, res) => {
    try {
        const groupId = req.query.groupId || process.env.POWERBI_GROUP_ID;

        // Obtenir le token
        const tokenResponse = await axios.post(
            `https://login.microsoftonline.com/${POWERBI_CONFIG.tenantId}/oauth2/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: POWERBI_CONFIG.clientId,
                client_secret: POWERBI_CONFIG.clientSecret,
                resource: POWERBI_CONFIG.resource
            }),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            }
        );

        const accessToken = tokenResponse.data.access_token;

        // Obtenir la liste des rapports
        const reportsResponse = await axios.get(
            `https://api.powerbi.com/v1.0/myorg/groups/${groupId}/reports`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        res.json(reportsResponse.data.value);
    } catch (error) {
        console.error('Erreur lors de la récupération des rapports:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Erreur lors de la récupération des rapports',
            details: error.response?.data || error.message
        });
    }
};

// Générer un token d'embed pour un rapport
exports.generateEmbedToken = async (req, res) => {
    try {
        const { reportId, groupId } = req.body;
        const targetGroupId = groupId || process.env.POWERBI_GROUP_ID;

        // Obtenir le token d'accès
        const tokenResponse = await axios.post(
            `https://login.microsoftonline.com/${POWERBI_CONFIG.tenantId}/oauth2/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: POWERBI_CONFIG.clientId,
                client_secret: POWERBI_CONFIG.clientSecret,
                resource: POWERBI_CONFIG.resource
            }),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            }
        );

        const accessToken = tokenResponse.data.access_token;

        // Générer le token d'embed
        const embedResponse = await axios.post(
            `https://api.powerbi.com/v1.0/myorg/groups/${targetGroupId}/reports/${reportId}/GenerateToken`,
            {
                accessLevel: 'View',
                allowSaveAs: false
            },
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        res.json({
            token: embedResponse.data.token,
            tokenId: embedResponse.data.tokenId,
            expiration: embedResponse.data.expiration
        });
    } catch (error) {
        console.error('Erreur lors de la génération du token embed:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Erreur lors de la génération du token embed',
            details: error.response?.data || error.message
        });
    }
};