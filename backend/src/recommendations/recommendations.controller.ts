import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';
import { recommendPoses } from './recommendation.matcher';
import { rankExactOccasionPoses } from './ai.recommender';
import { searchUnsplashInspiration } from './unsplash.service';

@Controller('api/v1/recommendations')
export class RecommendationsController {
  constructor(private db: PrismaService) {}

  @UseGuards(JwtGuard)
  @Post()
  async create(@Req() req: any, @Body() preferences: any) {
    const poses = await this.db.pose.findMany({
      where: { isPublished: true },
    });
    const deterministicItems = recommendPoses(poses, preferences);
    const aiOrder = await rankExactOccasionPoses(deterministicItems, preferences);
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

    const inspiration = await searchUnsplashInspiration(preferences, items.length);
    const recommendedItems = items.map((pose, index) => {
      const photo = inspiration[index];
      return photo
        ? { ...pose, imageUrl: photo.imageUrl, photoCredit: photo.photoCredit }
        : pose;
    });

    const saved = await this.db.recommendation.create({
      data: {
        userId: req.user.sub,
        preferences: JSON.stringify(preferences),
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

    return { id: saved.id, source: aiOrder?.length ? 'AI' : 'Matched', items: recommendedItems };
  }
}
