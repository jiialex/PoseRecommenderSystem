import { Controller, Get, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

const AVAILABLE_PLAN_CODES = ['FREE', 'PRO', 'PRO_YEARLY'];

@ApiTags('Plans')
@Controller('api/v1/plans')
export class PlansController {
  constructor(
    private db: PrismaService,
    private config: ConfigService,
  ) {}

  @Get()
  list() {
    return this.db.subscriptionPlan.findMany({
      where: { code: { in: AVAILABLE_PLAN_CODES } },
      orderBy: { price: 'asc' },
    });
  }

  @Get('pricing')
  async pricing() {
    const taxPercent = Number(this.config.get<string>('PAYMENT_TAX_PERCENT') ?? '5');
    if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
      throw new InternalServerErrorException('The payment tax percentage is not configured correctly.');
    }

    const storedPlans = await this.db.subscriptionPlan.findMany({
      where: { code: { in: AVAILABLE_PLAN_CODES } },
      orderBy: [{ price: 'asc' }, { intervalDays: 'asc' }],
    });

    const plans = storedPlans.map((plan) => {
      let features: unknown;
      let quotas: unknown;
      try {
        features = JSON.parse(plan.features);
        quotas = JSON.parse(plan.quotas);
      } catch {
        throw new InternalServerErrorException('The pricing plan details are not configured correctly.');
      }

      if (!Array.isArray(features) || !quotas || typeof quotas !== 'object' || Array.isArray(quotas)) {
        throw new InternalServerErrorException('The pricing plan details are not configured correctly.');
      }
      const limits = quotas as { dailyRecommendations?: number; recommendations?: number };
      const dailyRecommendations = Number(limits.dailyRecommendations ?? limits.recommendations);
      if (!Number.isInteger(dailyRecommendations) || dailyRecommendations < 1) {
        throw new InternalServerErrorException('The pricing plan limits are not configured correctly.');
      }

      return {
        ...plan,
        features: features.filter((feature): feature is string => typeof feature === 'string'),
        dailyRecommendations,
      };
    });

    return { plans, taxPercent };
  }
}
