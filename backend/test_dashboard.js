const axios = require('axios');

async function testDashboard() {
    try {
        // Get token first (you may need to adjust credentials)
        const loginResponse = await axios.post('http://localhost:5000/auth/login', {
            username: 'admin',
            password: 'admin123'
        });

        const token = loginResponse.data.token;
        console.log('✅ Login successful');

        // Test dashboard API
        const dashboardResponse = await axios.get('http://localhost:5000/api/dashboard/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('\n📊 Dashboard Stats:');
        console.log(JSON.stringify(dashboardResponse.data, null, 2));

    } catch (err) {
        console.error('❌ Erreur:', err.response?.data || err.message);
    }
}

testDashboard();
