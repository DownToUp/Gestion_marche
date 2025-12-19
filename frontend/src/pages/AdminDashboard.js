import React from 'react';

const SystemDashboard = () => {
    return (
        <div className="container mt-4">
            <h2 className="mb-4">Tableau de Bord Système</h2>

            {/* Placeholder for system widgets */}
            <div className="row mt-4">
                <div className="col-md-6">
                    <div className="card">
                        <div className="card-body">
                            <h5 className="card-title">Statistiques Système</h5>
                            <p className="card-text">A venir...</p>
                        </div>
                    </div>
                </div>
                <div className="col-md-6">
                    <div className="card">
                        <div className="card-body">
                            <h5 className="card-title">Logs d'Audit</h5>
                            <p className="card-text">A venir...</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemDashboard;
