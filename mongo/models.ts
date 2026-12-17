// The product catalog again, this time as MongoDB documents with Mongoose.
// Compare with the products / categories / product_categories tables in
// prisma/schema.prisma (notes in docs/mongodb-vs-postgres.md).
import { Schema, model } from 'mongoose';

const categorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
});

// Embedded: variants are always read together with their product and nobody
// else uses them, so they live inside the product document (no join needed).
const variantSchema = new Schema({
  sku: { type: String, required: true },
  color: { type: String, required: true },
  size: { type: String, enum: ['S', 'M', 'L', 'XL', 'ONE'], default: 'ONE' },
  stock: { type: Number, required: true, min: 0 },
});

const productSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true, trim: true, minlength: 2 },
    priceCents: {
      type: Number,
      required: true,
      min: [1, 'priceCents must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'priceCents must be a whole number',
      },
    },
    // Referenced: one category is shared by many products, so store its id
    // (like a foreign key) and load it with populate() when needed.
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    tags: [String],
    // Different products have different specs; no fixed columns needed
    specs: { type: Map, of: String },
    variants: [variantSchema],
  },
  { timestamps: true }, // createdAt / updatedAt
);

productSchema.index({ category: 1, priceCents: 1 });
productSchema.index({ 'variants.color': 1, 'variants.size': 1 });

export const Category = model('Category', categorySchema);
export const Product = model('Product', productSchema);
