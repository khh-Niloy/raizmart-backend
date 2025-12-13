// Simple test without database connection
require('dotenv').config();

async function testPathaoStores() {
  const baseUrl = process.env.PATHAO_BASE_URL;
  const clientId = process.env.PATHAO_CLIENT_ID;
  const clientSecret = process.env.PATHAO_CLIENT_SECRET;
  const username = process.env.PATHAO_USERNAME;
  const password = process.env.PATHAO_PASSWORD;

  console.log('Using base URL:', baseUrl);
  console.log('Client ID:', clientId);

  try {
    // Get access token
    console.log('\n1. Getting access token...');
    const tokenResponse = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'password',
        client_id: clientId,
        client_secret: clientSecret,
        username: username,
        password: password
      })
    });

    const tokenData = await tokenResponse.json();
    
    if (!tokenResponse.ok) {
      console.error('Token error:', tokenData);
      return;
    }

    console.log('✅ Token obtained successfully');
    
    // Get stores
    console.log('\n2. Fetching stores...');
    const storesResponse = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    const storesData = await storesResponse.json();
    
    if (!storesResponse.ok) {
      console.error('Stores error:', storesData);
      return;
    }

    console.log('✅ Stores fetched successfully:');
    console.log(JSON.stringify(storesData, null, 2));

    // If no stores, create one
    if (!storesData.data || storesData.data.length === 0) {
      console.log('\n3. Creating sandbox store...');
      
      const createStoreResponse = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokenData.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: "Raiz Mart Sandbox",
          contact_name: "Test Admin",
          contact_number: "01915910291",
          address: "House 123, Road 4, Sector 10, Uttara, Dhaka-1230, Bangladesh",
          city_id: 1,
          zone_id: 1,
          area_id: 1
        })
      });

      const createStoreData = await createStoreResponse.json();
      
      if (!createStoreResponse.ok) {
        console.error('Create store error:', createStoreData);
      } else {
        console.log('✅ Store created successfully:');
        console.log(JSON.stringify(createStoreData, null, 2));
      }
    }

  } catch (error) {
    console.error('Network error:', error.message);
  }
}

testPathaoStores();