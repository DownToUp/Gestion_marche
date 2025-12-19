import React, { useEffect, useState } from 'react';
import { Alert, Spinner, Button } from 'react-bootstrap';
import PowerBIService from '../api/powerbi.service';

const PowerBIEmbed = ({ reportId, groupId, height = '600px' }) => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [embedUrl, setEmbedUrl] = useState('');
    const [isConfigured, setIsConfigured] = useState(false);

    useEffect(() => {
        initializePowerBI();
    }, [reportId, groupId]);

    const initializePowerBI = async () => {
        try {
            setLoading(true);
            setError(null);

            // Vérifier si Power BI est configuré
            if (!PowerBIService.isConfigured()) {
                setIsConfigured(false);
                setLoading(false);
                return;
            }

            setIsConfigured(true);

            // Générer l'URL d'embed
            const url = PowerBIService.generateEmbedUrl(
                reportId || PowerBIService.config.reportId,
                groupId || PowerBIService.config.groupId
            );

            setEmbedUrl(url);
        } catch (err) {
            console.error('Erreur lors de l\'initialisation Power BI:', err);
            setError('Erreur lors du chargement du rapport Power BI');
        } finally {
            setLoading(false);
        }
    };

    const handleRetry = () => {
        initializePowerBI();
    };

    if (loading) {
        return (
            <div className="text-center py-5" style={{ height }}>
                <Spinner animation="border" size="lg" style={{ color: '#007bff' }} />
                <p className="mt-3">Chargement du rapport Power BI...</p>
            </div>
        );
    }

    if (error) {
        return (
            <Alert variant="danger" className="m-3">
                <Alert.Heading>Erreur Power BI</Alert.Heading>
                <p>{error}</p>
                <Button variant="outline-danger" size="sm" onClick={handleRetry}>
                    Réessayer
                </Button>
            </Alert>
        );
    }

    if (!isConfigured) {
        return (
            <div className="text-center py-5" style={{ height, backgroundColor: '#f8f9fa', borderRadius: '8px', border: '2px dashed #007bff' }}>
                <div style={{ fontSize: '4rem', opacity: 0.5, marginBottom: '1rem' }}>📊</div>
                <h4 style={{ color: '#007bff', marginBottom: '1rem' }}>Power BI Non Configuré</h4>
                <p className="text-muted mb-3">
                    Configurez votre rapport Power BI pour afficher les analyses interactives
                </p>
                <Button variant="primary">
                    ⚙️ Configurer Power BI
                </Button>
                <div className="mt-3 small text-muted">
                    <p><strong>Paramètres requis :</strong></p>
                    <ul className="text-start d-inline-block">
                        <li>Report ID</li>
                        <li>Group ID (Workspace)</li>
                        <li>Access Token</li>
                    </ul>
                </div>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height, position: 'relative' }}>
            <iframe
                title="Power BI Report"
                width="100%"
                height="100%"
                src={embedUrl}
                frameBorder="0"
                allowFullScreen="true"
                style={{
                    border: 'none',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}
                onLoad={() => setLoading(false)}
                onError={() => setError('Erreur de chargement du rapport')}
            />

            {/* Overlay pour indiquer que c'est Power BI */}
            <div style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                backgroundColor: 'rgba(0, 123, 255, 0.9)',
                color: 'white',
                padding: '4px 8px',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: 'bold'
            }}>
                🔗 Power BI
            </div>
        </div>
    );
};

export default PowerBIEmbed;