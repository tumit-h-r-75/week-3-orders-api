import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { toPage } from '../common/pagination.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UserResponseDto } from './dto/user-response.dto.js';

const userSelect = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
  profile: { select: { phone: true, address: true } },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const { phone, address, ...user } = dto;
    // duplicate email -> unique violation (P2002) -> 409 from the error filter
    return this.prisma.user.create({
      data: {
        ...user,
        profile: phone || address ? { create: { phone, address } } : undefined,
      },
      select: userSelect,
    });
  }

  async list(page: number, limit: number) {
    const where = { deletedAt: null };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return toPage(items, total, page, limit);
  }

  async findOne(id: number): Promise<UserResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: userSelect,
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  /** Soft delete: the row stays so old orders still point at a real customer. */
  async remove(id: number): Promise<void> {
    const { count } = await this.prisma.user.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException(`User ${id} not found`);
  }
}
