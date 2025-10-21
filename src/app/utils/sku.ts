

export function generateSkuFromVariant(productName: string, variant: any): string {
  // Generate product code from name (first 3 chars of each word)
  const productCode = productName
    .split(' ')
    .map(word => word.substring(0, 3).toUpperCase())
    .join('');
  
  // Extract variant details
  const color = variant.colorName?.replace(/\s+/g, '').toUpperCase() || 'DEF';
  const storage = variant.storage?.replace(/\s+/g, '').toUpperCase() || 'DEF';
  const region = variant.region?.replace(/\s+/g, '').toUpperCase() || 'DEF';
  
  // Generate random code
  const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
  
  // Generate timestamp
  const timestamp = Date.now().toString().slice(-4);
  
  // Combine all parts
  const sku = `${productCode}-${color}-${storage}-${region}-${randomCode}-${timestamp}`;
  
  return sku;
}
