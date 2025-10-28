export const generateSkuFromManualVariant = (
  productName: string,
  attributeSelections: any[]
): string => {
  const namePrefix = productName.substring(0, 3).toUpperCase();
  const attributeValues = attributeSelections
    .map((attr) => attr.selectedValue.substring(0, 3).toUpperCase())
    .join("-");

  return `${namePrefix}-${attributeValues}-${Date.now().toString().slice(-4)}`;
};