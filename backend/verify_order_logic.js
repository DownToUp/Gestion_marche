const BASE_URL = 'http://localhost:5000';

const adminUser = {
    nom_complet: 'Admin User',
    login: 'admin_test_logic',
    password: 'password123',
    email: 'admin_logic@test.com',
    id_privilege: 1
};

// Hardcoded IDs from setup_test_data.js output
// Update these if you run setup again and they change!
const TEST_DATA = {
    codbeni: 8,
    codart: 'ART_TEST_01',
    doc_id: 2
};

async function request(url, method, body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
        const response = await fetch(`${BASE_URL}${url}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await response.json();
        return { status: response.status, data };
    } catch (e) {
        console.error(`Request failed: ${method} ${url}`, e);
        return { status: 500, data: { error: e.message } };
    }
}

async function run() {
    console.log('🚀 Starting Order Logic Verification...');

    // 1. Login Admin
    let res = await request('/auth/login', 'POST', { login: adminUser.login, password: adminUser.password });
    if (!res.data.token) {
        // Try register if login fails
        console.log('Login failed, trying register...');
        res = await request('/auth/register', 'POST', adminUser);
        if (res.status === 201) {
            res = await request('/auth/login', 'POST', { login: adminUser.login, password: adminUser.password });
        }
    }

    const token = res.data.token;
    if (!token) {
        console.error('❌ Failed to login admin:', res.data);
        return;
    }
    console.log('✅ Admin logged in.');

    const { codbeni, codart, doc_id } = TEST_DATA;
    console.log(`ℹ️ Using Test Data: Beneficiaire=${codbeni}, Article=${codart}, Marche=${doc_id}`);

    // 3. Check Initial Status
    console.log('\n3. Checking Initial Status...');
    // URL corrected: /besoins instead of /api/besoins
    res = await request(`/besoins/status/${codbeni}/${codart}`, 'GET', null, token);
    console.log('Initial Status:', res.data);

    // 4. Create Order (60 units) - Should Success
    console.log('\n4. Creating Order (60 units)...');
    const order1 = {
        doc_id,
        datcommande: new Date().toISOString(),
        reference: `CMD_${Math.floor(Math.random() * 10000)}`,
        observation: 'Test Order 1',
        codbeni,
        articles: [{ codart, quantite: 60 }]
    };
    // URL corrected: /commandes instead of /api/commandes
    res = await request('/commandes', 'POST', order1, token);
    console.log('Order 1 Result:', res.status, res.data);

    // 5. Check Status (Should be 40 remaining)
    console.log('\n5. Checking Status after Order 1...');
    res = await request(`/besoins/status/${codbeni}/${codart}`, 'GET', null, token);
    console.log('Status:', res.data);

    // 6. Create Order (50 units) - Should Fail
    console.log('\n6. Creating Order (50 units) - Expect Failure...');
    const order2 = {
        doc_id,
        datcommande: new Date().toISOString(),
        reference: `CMD_${Math.floor(Math.random() * 10000)}`,
        observation: 'Test Order 2',
        codbeni,
        articles: [{ codart, quantite: 50 }]
    };
    res = await request('/commandes', 'POST', order2, token);
    console.log('Order 2 Result:', res.status, res.data);

    // 7. Create Order (40 units) - Should Success
    console.log('\n7. Creating Order (40 units) - Expect Success...');
    const order3 = {
        doc_id,
        datcommande: new Date().toISOString(),
        reference: `CMD_${Math.floor(Math.random() * 10000)}`,
        observation: 'Test Order 3',
        codbeni,
        articles: [{ codart, quantite: 40 }]
    };
    res = await request('/commandes', 'POST', order3, token);
    console.log('Order 3 Result:', res.status, res.data);

    // 8. Final Status
    console.log('\n8. Checking Final Status...');
    res = await request(`/besoins/status/${codbeni}/${codart}`, 'GET', null, token);
    console.log('Final Status:', res.data);

    console.log('\n🎉 Verification Complete.');
}

run();
