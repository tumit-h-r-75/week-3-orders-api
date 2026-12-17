import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toPage } from '../common/pagination.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQueryDto } from './dto/list-products-query.dto.js';
import type { ProductResponseDto } from './dto/product-response.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';

const productInclude = {
  categories: {
    select: { category: { select: { id: true, name: true, slug: true } } },
  },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toResponse(p: ProductRow): ProductResponseDto {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    stock: p.stock,
    categories: p.categories.map((c) => c.category),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    const { categoryIds, ...data } = dto;
    const product = await this.prisma.product.create({
      data: {
        ...data,
        categories: categoryIds?.length
          ? { create: categoryIds.map((categoryId) => ({ categoryId })) }
          : undefined,
      },
      include: productInclude,
    });
    return toResponse(product);
  }

  async list(query: ListProductsQueryDto) {
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      ...(query.category && {
        categories: { some: { category: { slug: query.category } } },
      }),
      ...(query.search && {
        name: { contains: query.search, mode: 'insensitive' },
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { id: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return toPage(rows.map(toResponse), total, query.page, query.limit);
  }

  async findOne(id: number): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: productInclude,
    });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return toResponse(product);
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.findOne(id); // 404 for missing or soft-deleted products
    const product = await this.prisma.product.update({
      where: { id },
      data: dto,
      include: productInclude,
    });
    return toResponse(product);
  }

  /** Soft delete: old order items still reference this product. */
  async remove(id: number): Promise<void> {
    const { count } = await this.prisma.product.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException(`Product ${id} not found`);
  }
}
