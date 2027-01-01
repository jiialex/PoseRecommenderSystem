import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';
import { recommendPoses } from './recommendation.matcher';
import {
  generatePosesForOutfit,
  rankExactOccasionPoses,
} from './ai.recommender';
import { searchPixabayInspiration } from './pixabay.service';
import { searchUnsplashInspiration } from './unsplash.service';

@ApiTags('Recommendations')
@Controller('api/v1/recommendations')
export class RecommendationsController {
  constructor(private db: PrismaService) {}

  @UseGuards(JwtGuard)
  @ApiBearerAuth('JWT-auth')
  @Post()
  async create(@Req() req: any, @Body() preferences: any) {
    const userId = req.user.sub;
    const now = new Date();
    const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const reservation = await this.db.$transaction(async (transaction) => {
      const activeSubscription = await transaction.userSubscription.findFirst({
        where: { userId, status: 'ACTIVE', startsAt: { lte: now }, expiresAt: { gt: now } },
        include: { plan: true },
        orderBy: { expiresAt: 'desc' },
      });
      const plan = activeSubscription?.plan
        ?? await transaction.subscriptionPlan.findUnique({ where: { code: 'FREE' } });
      if (!plan) {
        throw new InternalServerErrorException('The Free recommendation plan is not configured.');
      }

      let parsedQuotas: unknown;
      try {
        parsedQuotas = JSON.parse(plan.quotas);
      } catch {
        throw new InternalServerErrorException('Recommendation limits are not configured correctly.');
      }
      if (!parsedQuotas || typeof parsedQuotas !== 'object' || Array.isArray(parsedQuotas)) {
        throw new InternalServerErrorException('Recommendation limits are not configured correctly.');
      }
      const quotas = parsedQuotas as { dailyRecommendations?: number; recommendations?: number };
      const limit = Number(quotas.dailyRecommendations ?? quotas.recommendations);
      if (!Number.isInteger(limit) || limit < 1) {
        throw new InternalServerErrorException('Recommendation limits are not configured correctly.');
      }

      const used = await transaction.recommendation.count({
        where: { userId, createdAt: { gte: windowStart } },
      });
      if (used >= limit) {
        throw new HttpException(
          `You've reached the ${plan.name} limit of ${limit} recommendations in 24 hours. Upgrade to Premium for more.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const recommendation = await transaction.recommendation.create({
        data: { userId, preferences: JSON.stringify(preferences) },
      });
      return { recommendation, planCode: plan.code, planName: plan.name, limit, used: used + 1 };
    });

    const poses = await this.db.pose.findMany({ where: { isPublished: true } });
    const deterministicItems = recommendPoses(poses, preferences);
    const aiCandidates = deterministicItems.map((pose) => ({
      id: pose.id,
      name: typeof pose.name === 'string' ? pose.name : '',
      description: typeof pose.description === 'string' ? pose.description : '',
      bodyPositioning: typeof pose.bodyPositioning === 'string' ? pose.bodyPositioning : '',
      handPlacement: typeof pose.handPlacement === 'string' ? pose.handPlacement : '',
      facialExpression: typeof pose.facialExpression === 'string' ? pose.facialExpression : '',
      cameraAngle: typeof pose.cameraAngle === 'string' ? pose.cameraAngle : '',
      tips: typeof pose.tips === 'string' ? pose.tips : '',
      difficulty: typeof pose.difficulty === 'string' ? pose.difficulty : '',
      occasions: pose.occasions,
      outfitTypes: pose.outfitTypes,
      locations: pose.locations,
      moods: pose.moods,
      styles: pose.styles,
    }));
    const aiOrder = await rankExactOccasionPoses(aiCandidates, preferences);
    let items = deterministicItems;

    if (aiOrder?.length) {
      const aiMap = new Map(aiOrder.map((entry) => [entry.id, entry]));
      const reordered = aiOrder
        .map((entry) => {
          const pose = deterministicItems.find((candidate) => candidate.id === entry.id);
          return pose ? { ...pose, reason: entry.reason } : null;
        })
        .filter(Boolean) as typeof deterministicItems;
      const remaining = deterministicItems.filter((pose) => !aiMap.has(pose.id));
      items = [...reordered, ...remaining];
    }

    const generatedPoses = await generatePosesForOutfit(preferences, {
      count: 1,
      avoidNames: items.map((pose) => pose.name),
    });
    const poseCandidates = [
      ...items,
      ...(generatedPoses ?? []).map((pose) => ({
        ...pose,
        score: 0,
        reason: pose.outfitNotes,
      })),
    ];
    const imageSearchPoses = poseCandidates.map((pose) => ({
      name: pose.name,
      description: pose.description,
      bodyPositioning: pose.bodyPositioning,
      handPlacement: pose.handPlacement,
    }));
    const pixabayImages = await searchPixabayInspiration(imageSearchPoses, preferences);
    const unsplashImages = pixabayImages.length < poseCandidates.length
      ? await searchUnsplashInspiration(
        preferences,
        Math.min(30, poseCandidates.length - pixabayImages.length),
        imageSearchPoses,
      )
      : [];
    const inspirationImages = [...pixabayImages, ...unsplashImages];
    const images = poseCandidates.slice(0, inspirationImages.length).map((pose, index) => ({
      ...pose,
      ...inspirationImages[index],
    }));

    const saved = await this.db.recommendation.update({
      where: { id: reservation.recommendation.id },
      data: {
        items: {
          create: items.map((pose, index) => ({
            poseId: pose.id,
            rank: index + 1,
            score: pose.score,
            reason: pose.reason,
          })),
        },
      },
    });

    return {
      id: saved.id,
      source: aiOrder?.length ? 'AI' : 'Matched',
      items,
      images,
      usage: {
        planCode: reservation.planCode,
        planName: reservation.planName,
        used: reservation.used,
        limit: reservation.limit,
        remaining: Math.max(0, reservation.limit - reservation.used),
      },
    };
  }
}
