// Using native fetch (Node 18+)

const BASE_URL = 'http://localhost:5000';

const adminUser = {
    nom_complet: 'Admin User',
    login: 'admin_test',
    password: 'password123',
    email: 'admin@test.com',
    id_privilege: 1 // Admin
};

const targetUser = {
    nom_complet: 'Target User',
    login: 'target_user',
    password: 'password123',
    email: 'target@test.com',
    id_privilege: 2 // Acheteur (assumed)
};

async function request(url, method, body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    console.log(`Requesting ${method} ${url} with headers:`, headers);

    const response = await fetch(`${BASE_URL}${url}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });

    const data = await response.json();
    return { status: response.status, data };
}

async function runVerification() {
    console.log('🚀 Starting Role Management Verification...');

    // 1. Register/Login Admin
    console.log('\n1. Registering/Logging in Admin...');
    const adminSuffix = Math.floor(Math.random() * 1000);
    const currentAdmin = { ...adminUser, login: `admin_${adminSuffix}`, email: `admin_${adminSuffix}@test.com` };

    let res = await request('/auth/register', 'POST', currentAdmin);
    if (res.status !== 201) {
        console.error('❌ Failed to register admin:', res.data);
        // Try default admin
        res = await request('/auth/login', 'POST', { login: adminUser.login, password: adminUser.password });
        if (!res.data.token) {
            console.error('❌ Failed to login default admin too.');
            return;
        }
    }

    const adminToken = res.data.token;
    console.log('✅ Admin logged in. Token obtained.');

    // 3. Fetch Roles (Admin only)
    console.log('\n3. Fetching Roles (Admin)...');
    res = await request('/api/roles', 'GET', null, adminToken);
    if (res.status === 200) {
        console.log(`✅ Roles fetched: ${res.data.length} roles found.`);
        console.log('Roles:', JSON.stringify(res.data, null, 2));

        // Check if Admin role exists and what ID it has
        const adminRole = res.data.find(r => r.nom_privilege === 'Admin');
        if (adminRole) {
            console.log(`ℹ️ Admin role ID is: ${adminRole.id_privilege}`);
            if (currentAdmin.id_privilege !== adminRole.id_privilege) {
                console.warn(`⚠️ Registered admin has privilege ${currentAdmin.id_privilege} but Admin role ID is ${adminRole.id_privilege}. This might cause 403.`);
            }
        } else {
            console.warn('⚠️ No role named "Admin" found!');
        }
    } else {
        console.error('❌ Failed to fetch roles:', res.status, res.data);
        // If 403, it means our admin user is not recognized as Admin.
        if (res.status === 403) {
            console.error('⛔ Access Denied. The user does not have Admin privilege.');
            return;
        }
    }

    // 2. Register Target User
    console.log('\n2. Registering Target User...');
    const targetSuffix = Math.floor(Math.random() * 1000);
    const currentTarget = { ...targetUser, login: `target_${targetSuffix}`, email: `target_${targetSuffix}@test.com` };

    res = await request('/auth/register', 'POST', currentTarget);
    let targetUserId;
    if (res.status === 201) {
        targetUserId = res.data.id_user;
        console.log(`✅ Target user registered with ID: ${targetUserId}`);
    } else {
        console.error('❌ Failed to register target user:', res.data);
        return;
    }

    // 4. Fetch Users (Admin only)
    console.log('\n4. Fetching Users (Admin)...');
    res = await request('/api/users', 'GET', null, adminToken);
    if (res.status === 200) {
        console.log(`✅ Users fetched: ${res.data.length} users found.`);
        // console.log('Users:', JSON.stringify(res.data, null, 2));
    } else {
        console.error('❌ Failed to fetch users:', res.status, res.data);
    }

    if (!targetUserId) {
        console.error('❌ No target user ID.');
        return;
    }

    // 5. Update Target User Role
    console.log(`\n5. Updating Target User Role (ID: ${targetUserId}) to 3...`);
    res = await request(`/api/roles/user/${targetUserId}`, 'PUT', { id_privilege: 3 }, adminToken);
    if (res.status === 200) {
        console.log('✅ Role updated successfully.');
        console.log('New User Data:', res.data.user);
    } else {
        console.error('❌ Failed to update role:', res.status, res.data);
    }

    console.log('\n🎉 Verification Complete.');
}

runVerification();
