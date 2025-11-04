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
    discountedPrice: variantData.discountedPrice, // Discounted price if provided
    stock: variantData.stock,
    isActive: true,
  };
};
