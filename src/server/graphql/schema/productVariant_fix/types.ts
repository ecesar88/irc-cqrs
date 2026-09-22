import { Prisma } from "../../../../prisma/generated/client";
import { builder } from "../../builder";

type ProductVariant = Prisma.ProductVariantGetPayload<{}>;

export const ProductVariantRef = builder.objectRef<ProductVariant>("ProductVariant");

export const ProductVariant = ProductVariantRef.implement({
  description: "Product Variant entry",
  fields: (t) => ({
    id: t.exposeString("id"),
    name: t.exposeString("name"),
    productNumber: t.exposeInt("productNumber"),
    sku: t.exposeString("sku")
  })
})
