import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    HealthModule,
    UsersModule,
    ProductsModule,
    OrdersModule,
    ReportsModule,
  ],
})
export class AppModule {}
