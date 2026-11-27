import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';

@Controller('api/v1/recommendations')
export class RecommendationsController {
  constructor(private db: PrismaService) {}

  @UseGuards(JwtGuard)
  @Post()
  async create(@Req() req: any, @Body() preferences: any) {
    const people = Number(preferences.people || 1);
    const poses = await this.db.pose.findMany({
      where: {
        isPublished: true,
        minPeople: { lte: people },
        maxPeople: { gte: people },
      },
    });
    const fields = {
      occasion: 'occasions',
      outfit: 'outfitTypes',
      location: 'locations',
      mood: 'moods',
      style: 'styles',
    } as const;

    const items = poses
      .map((pose) => {
        let score = 0;

        for (const [input, field] of Object.entries(fields) as [
          keyof typeof fields,
          (typeof fields)[keyof typeof fields],
        ][]) {
          const wanted = String(preferences[input] || '').toLowerCase();
          if (
            wanted &&
            JSON.parse(pose[field] || '[]').some(
              (value: string) => value.toLowerCase() === wanted,
            )
          ) {
            score += 3;
          }
        }

        if (people >= pose.minPeople && people <= pose.maxPeople) {
          score += 2;
        }
        if (
          preferences.gender &&
          pose.genderCategory !== 'ANY' &&
          pose.genderCategory !== preferences.gender
        ) {
          score -= 2;
        }

        return {
          ...pose,
          score,
          reason:
            score >= 6
              ? 'Strong match for your selected style and occasion.'
              : 'A complementary pose you may also enjoy.',
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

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

    return { id: saved.id, items };
  }
}
