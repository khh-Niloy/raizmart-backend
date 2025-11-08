import {
  ICreateVariant,
  IProductAttribute,
  IVariant,
} from "../modules/product/product.interface";
import { generateSkuFromManualVariant } from "./sku";

export const createVariantFromSelections = (
  productName: string,
  attributes: IProductAttribute[],
  variantData: ICreateVariant
): IVariant => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const attributeCombination: any[] = [];

  // Build attribute combination
  variantData.attributeSelections.forEach((selection) => {
    const attribute = attributes.find(
      (attr) => attr.type === selection.attributeType
    );
    if (attribute) {
      const selectedValue = attribute.values.find(
        (val) => val.value === selection.selectedValue
      );
      if (selectedValue) {
        attributeCombination.push({
          attributeName: attribute.name,
          attributeType: attribute.type,
          attributeValue: selectedValue.value,
          attributeLabel: selectedValue.label,
        });
      }
    }
  });

  return {
    sku: generateSkuFromManualVariant(
      productName,
      variantData.attributeSelections
    ),
    attributeCombination,
    finalPrice: variantData.price, // Use direct price from frontend (original price)
    discountPercentage: variantData.discountPercentage, // Discount percentage if provided
    // Compute discountedPrice if not provided and price is numeric
    discountedPrice:
      variantData.discountedPrice !== undefined
        ? variantData.discountedPrice
        : (typeof variantData.price === 'number' && typeof variantData.discountPercentage === 'number'
            ? Number((variantData.price * (1 - variantData.discountPercentage / 100)).toFixed(2))
            : undefined),
    stock: variantData.stock,
    isActive: variantData.isActive !== undefined ? variantData.isActive : true,
  };
};
