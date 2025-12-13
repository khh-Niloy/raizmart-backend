// Check Pathao sandbox orders via API
require('dotenv').config();

async function checkPathaoOrders() {
  const baseUrl = process.env.PATHAO_BASE_URL;
  const clientId = process.env.PATHAO_CLIENT_ID;
  const clientSecret = process.env.PATHAO_CLIENT_SECRET;
  const username = process.env.PATHAO_USERNAME;
  const password = process.env.PATHAO_PASSWORD;

  console.log('Checking Pathao sandbox orders...');
  console.log('Base URL:', baseUrl);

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
      console.error('❌ Token error:', tokenData);
      return;
    }

    console.log('✅ Token obtained successfully');
    
    // Get orders - try different endpoints
    const ordersEndpoints = [
      '/aladdin/api/v1/orders',
      '/aladdin/api/v1/orders/list',
      '/aladdin/api/v1/merchant/orders'
    ];

    for (const endpoint of ordersEndpoints) {
      console.log(`\n2. Trying endpoint: ${endpoint}`);
      
      try {
        const ordersResponse = await fetch(`${baseUrl}${endpoint}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${tokenData.access_token}`,
            'Content-Type': 'application/json'
          }
        });

        const ordersData = await ordersResponse.json();
        
        if (ordersResponse.ok) {
          console.log(`✅ Orders from ${endpoint}:`);
          console.log(JSON.stringify(ordersData, null, 2));
          
          // Look for our specific order
          if (ordersData.data && Array.isArray(ordersData.data)) {
            const ourOrder = ordersData.data.find(order => 
              order.consignment_id === 'DT0812256KWXZA' || 
              order.merchant_order_id === '69170b78d15f5422749f9e1f'
            );
            
            if (ourOrder) {
              console.log('\n🎯 Found our order:');
              console.log(JSON.stringify(ourOrder, null, 2));
            }
          }
          break; // Success, no need to try other endpoints
        } else {
          console.log(`❌ Error from ${endpoint}:`, ordersData);
        }
      } catch (err) {
        console.log(`❌ Network error for ${endpoint}:`, err.message);
      }
    }

    // Try to get specific order by consignment ID
    console.log('\n3. Trying to get specific order by consignment ID...');
    try {
      const specificOrderResponse = await fetch(`${baseUrl}/aladdin/api/v1/orders/DT0812256KWXZA`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${tokenData.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      const specificOrderData = await specificOrderResponse.json();
      
      if (specificOrderResponse.ok) {
        console.log('✅ Specific order found:');
        console.log(JSON.stringify(specificOrderData, null, 2));
      } else {
        console.log('❌ Specific order error:', specificOrderData);
      }
    } catch (err) {
      console.log('❌ Specific order network error:', err.message);
    }

  } catch (error) {
    console.error('❌ Network error:', error.message);
  }
}

checkPathaoOrders();