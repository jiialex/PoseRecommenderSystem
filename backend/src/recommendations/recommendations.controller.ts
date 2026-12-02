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
    const occasion = String(preferences.occasion || '').trim().toLowerCase();
    const poses = await this.db.pose.findMany({
      where: {
        isPublished: true,
        minPeople: { lte: people },
        maxPeople: { gte: people },
      },
    });
    const fields = [
      { input: 'outfit', field: 'outfitTypes', label: 'outfit' },
      { input: 'location', field: 'locations', label: 'location' },
      { input: 'mood', field: 'moods', label: 'mood' },
      { input: 'style', field: 'styles', label: 'style' },
    ] as const;
    const occasionMatches = occasion
      ? poses.filter((pose) =>
          JSON.parse(pose.occasions || '[]').some(
            (value: string) => value.trim().toLowerCase() === occasion,
          ),
        )
      : [];
    const candidates = occasionMatches.length ? occasionMatches : poses;

    const items = candidates
      .map((pose) => {
        let score = 0;
        const matchedPreferences: string[] = [];

        if (
          occasion &&
          JSON.parse(pose.occasions || '[]').some(
            (value: string) => value.trim().toLowerCase() === occasion,
          )
        ) {
          score += 10;
          matchedPreferences.push('occasion');
        }

        for (const { input, field, label } of fields) {
          const wanted = String(preferences[input] || '').trim().toLowerCase();
          if (
            wanted &&
            JSON.parse(pose[field] || '[]').some(
              (value: string) => value.trim().toLowerCase() === wanted,
            )
          ) {
            score += 2;
            matchedPreferences.push(label);
          }
        }

        if (people >= pose.minPeople && people <= pose.maxPeople) {
          score += 1;
        }
        if (
          preferences.gender &&
          pose.genderCategory !== 'ANY' &&
          pose.genderCategory.toLowerCase() !==
            String(preferences.gender).toLowerCase()
        ) {
          score -= 1;
        }

        return {
          ...pose,
          score,
          reason: occasion && occasionMatches.length === 0
            ? `No exact ${occasion} poses yet; this is a close match for your other preferences.`
            : matchedPreferences.length
              ? `Matches your ${matchedPreferences.join(', ')} preferences.`
              : `Fits your photo for ${people} ${people === 1 ? 'person' : 'people'}.`,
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
