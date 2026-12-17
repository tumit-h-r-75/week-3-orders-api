import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { ProductsModule } from './products/products.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [HealthModule, UsersModule, ProductsModule],
})
export class AppModule {}
