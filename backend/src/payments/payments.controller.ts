import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UseGuards,
  Body,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

type ChapaResponse = {
  status?: string;
  data?: {
    checkout_url?: string;
    status?: string;
    tx_ref?: string;
    amount?: string | number;
    currency?: string;
  };
};

@UseGuards(JwtGuard)
@ApiBearerAuth('JWT-auth')
@ApiTags('Payments')
@Controller('api/v1/payments')
export class PaymentsController {
  constructor(
    private db: PrismaService,
    private config: ConfigService,
  ) {}

  @Get('current')
  async current(@Req() request: any) {
    const now = new Date();
    const subscription = await this.db.userSubscription.findFirst({
      where: {
        userId: request.user.sub,
        status: 'ACTIVE',
        startsAt: { lte: now },
        expiresAt: { gt: now },
      },
      include: { plan: true },
      orderBy: { expiresAt: 'desc' },
    });
    const plan = subscription?.plan
      ?? await this.db.subscriptionPlan.findUnique({ where: { code: 'FREE' } });
    if (!plan) throw new NotFoundException('The Free plan is not configured.');
    return { planCode: plan.code, planName: plan.name, expiresAt: subscription?.expiresAt ?? null };
  }

  @Post('initialize')
  async initialize(
    @Req() request: any,
    @Body() body: { planCode?: string; firstName?: string; lastName?: string; receiptEmail?: string },
  ) {
    const planCode = body?.planCode;
    if (planCode !== 'PRO' && planCode !== 'PRO_YEARLY') {
      throw new BadRequestException('Choose a valid paid plan.');
    }

    const firstName = String(body?.firstName || '').trim();
    const lastName = String(body?.lastName || '').trim();
    const receiptEmail = String(body?.receiptEmail || '').trim().toLowerCase();
    if (!firstName || firstName.length > 80 || !lastName || lastName.length > 80) {
      throw new BadRequestException('Enter a valid first and last name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(receiptEmail)) {
      throw new BadRequestException('Enter a valid receipt email address.');
    }

    const secretKey = this.config.get<string>('CHAPA_SECRET_KEY');
    if (!secretKey) {
      throw new ServiceUnavailableException('Chapa payments are not configured yet.');
    }

    const taxPercent = Number(this.config.get<string>('PAYMENT_TAX_PERCENT') ?? '5');
    if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
      throw new ServiceUnavailableException('The payment tax percentage is not configured correctly.');
    }

    const [user, plan] = await Promise.all([
      this.db.user.findUnique({ where: { id: request.user.sub } }),
      this.db.subscriptionPlan.findUnique({ where: { code: planCode } }),
    ]);
    if (!user) throw new NotFoundException('Account not found.');
    if (!plan || plan.price <= 0) throw new NotFoundException('The selected plan is unavailable.');

    const taxAmount = Number((plan.price * taxPercent / 100).toFixed(2));
    const totalAmount = Number((plan.price + taxAmount).toFixed(2));
    const txRef = `POSELY-${crypto.randomUUID()}`;
    const payment = await this.db.payment.create({
      data: {
        userId: user.id,
        planId: plan.id,
        txRef,
        amount: totalAmount,
        currency: plan.currency,
        provider: 'CHAPA',
      },
    });

    const frontendUrl = (this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000').replace(/\/+$/, '');
    let response: Response;
    try {
      response = await fetch('https://api.chapa.co/v1/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: String(payment.amount),
          currency: payment.currency,
          email: receiptEmail,
          first_name: firstName,
          last_name: lastName,
          tx_ref: txRef,
          return_url: `${frontendUrl}/premium/return?tx_ref=${encodeURIComponent(txRef)}`,
          customization: {
            title: `POSELY ${plan.name}`,
            description: `${plan.name} subscription`,
          },
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      await this.db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      throw new BadGatewayException('Could not start checkout with Chapa. Please try again.');
    }

    const result = (await response.json().catch(() => null)) as ChapaResponse | null;
    const checkoutUrl = result?.data?.checkout_url;
    let validCheckoutUrl = false;
    if (typeof checkoutUrl === 'string') {
      try {
        const url = new URL(checkoutUrl);
        validCheckoutUrl = url.protocol === 'https:' && url.hostname === 'checkout.chapa.co';
      } catch {
        validCheckoutUrl = false;
      }
    }

    if (!response.ok || result?.status !== 'success' || !validCheckoutUrl) {
      await this.db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      throw new BadGatewayException('Chapa could not create a checkout session. Please try again.');
    }

    return { checkoutUrl, txRef };
  }

  @Get('verify')
  async verify(@Req() request: any, @Query('tx_ref') txRef?: string) {
    if (!txRef) throw new BadRequestException('A transaction reference is required.');

    const payment = await this.db.payment.findFirst({
      where: { txRef, userId: request.user.sub },
    });
    if (!payment) throw new NotFoundException('Payment not found.');
    const plan = await this.db.subscriptionPlan.findUnique({ where: { id: payment.planId } });
    if (!plan) throw new NotFoundException('The purchased plan is no longer available.');
    if (payment.status === 'SUCCESS') {
      return { status: 'SUCCESS', planName: plan.name, planCode: plan.code };
    }

    const secretKey = this.config.get<string>('CHAPA_SECRET_KEY');
    if (!secretKey) {
      throw new ServiceUnavailableException('Chapa payments are not configured yet.');
    }

    let response: Response;
    try {
      response = await fetch(
        `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
        {
          headers: { Authorization: `Bearer ${secretKey}` },
          signal: AbortSignal.timeout(15000),
        },
      );
    } catch {
      throw new BadGatewayException('Could not verify the payment with Chapa. Please try again.');
    }

    const result = (await response.json().catch(() => null)) as ChapaResponse | null;
    if (!response.ok || !result?.data) {
      throw new BadGatewayException('Could not verify the payment with Chapa. Please try again.');
    }

    const providerStatus = result.data.status?.toLowerCase();
    if (providerStatus !== 'success') {
      const status = providerStatus === 'failed' ? 'FAILED' : 'PENDING';
      if (payment.status !== status) {
        await this.db.payment.update({ where: { id: payment.id }, data: { status } });
      }
      return { status, planCode: plan.code };
    }

    const matchesPayment =
      result.data.tx_ref === payment.txRef &&
      Number(result.data.amount) === payment.amount &&
      result.data.currency?.toUpperCase() === payment.currency.toUpperCase();
    if (!matchesPayment) {
      await this.db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      throw new ConflictException('The verified payment details do not match this purchase.');
    }

    await this.db.$transaction(async (transaction) => {
      const updatedPayment = await transaction.payment.updateMany({
        where: { id: payment.id, status: { not: 'SUCCESS' } },
        data: { status: 'SUCCESS' },
      });
      if (updatedPayment.count > 0) {
        const now = new Date();
        const currentSubscription = await transaction.userSubscription.findFirst({
          where: {
            userId: payment.userId,
            status: 'ACTIVE',
            startsAt: { lte: now },
            expiresAt: { gt: now },
          },
          orderBy: { expiresAt: 'desc' },
        });
        const startsAt = currentSubscription && currentSubscription.expiresAt > now
          ? currentSubscription.expiresAt
          : now;
        await transaction.userSubscription.create({
          data: {
            userId: payment.userId,
            planId: payment.planId,
            status: 'ACTIVE',
            startsAt,
            expiresAt: new Date(startsAt.getTime() + plan.intervalDays * 24 * 60 * 60 * 1000),
          },
        });
      }
    });

    return { status: 'SUCCESS', planName: plan.name, planCode: plan.code };
  }
}
