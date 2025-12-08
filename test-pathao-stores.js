// Temporary script to check available Pathao stores and create sandbox store
const { pathaoService } = require('./dist/app/modules/pathao/pathao.service');

async function checkAndCreateStores() {
  try {
    console.log('Fetching available Pathao stores...');
    const stores = await pathaoService.getStores();
    console.log('Available stores:', JSON.stringify(stores, null, 2));
    
    // If no stores found, create a sandbox store
    if (!stores.data || stores.data.length === 0) {
      console.log('\nNo stores found. Creating a sandbox store...');
      
      const newStore = await pathaoService.createStore({
        name: "Raiz Mart Sandbox",
        contact_name: "Test Admin",
        contact_number: "01915910291", // Use your phone number
        address: "House 123, Road 4, Sector 10, Uttara, Dhaka-1230, Bangladesh",
        city_id: 1, // Dhaka
        zone_id: 1, // Default zone
        area_id: 1  // Default area
      });
      
      console.log('New store created:', JSON.stringify(newStore, null, 2));
    }
  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Response:', JSON.stringify(error.response, null, 2));
    }
  }
}

checkAndCreateStores();