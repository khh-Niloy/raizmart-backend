import {
  IProductAttribute,
  TechAttributeTypes,
} from "../modules/product/product.interface";

export const processAttributeImages = (
  attributes: IProductAttribute[],
  files: Express.Multer.File[]
) => {
  return attributes.map((attribute) => {
    if (attribute.type === TechAttributeTypes.COLOR) {
      return {
        ...attribute,
        values: attribute.values.map((value, valueIndex) => {
          const colorImages = files
            .filter((file) =>
              file.fieldname.includes(
                `attributes[${attributes.indexOf(
                  attribute
                )}][values][${valueIndex}][images]`
              )
            )
            .map((file) => file.path);

          return {
            ...value,
            images: colorImages.length > 0 ? colorImages : value.images || [],
          };
        }),
      };
    }
    return attribute;
  });
};
