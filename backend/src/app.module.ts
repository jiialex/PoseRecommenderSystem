import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { FavoritesController } from './favorites/favorites.controller';
import { PlansController } from './plans/plans.controller';
import { PosesController } from './poses/poses.controller';
import { PrismaModule } from './prisma/prisma.module';
import { RecommendationsController } from './recommendations/recommendations.controller';
import { AppController } from './app.controller';
import { PaymentsController } from './payments/payments.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, AuthModule],
  controllers: [
    AppController,
    PosesController,
    RecommendationsController,
    FavoritesController,
    PlansController,
    PaymentsController,
  ],
})
export class AppModule {}
