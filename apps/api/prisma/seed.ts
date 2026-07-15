import { PrismaClient } from '@prisma/client';
import { hash } from 'argon2';
import { createHash } from 'node:crypto';

const db = new PrismaClient();
if (process.env.NODE_ENV === 'production') throw new Error('Demo seed is disabled in production');
const IDS = {
  driverProfile: '10000000-0000-4000-8000-000000000001',
  vehicle: '20000000-0000-4000-8000-000000000001',
  verification: '30000000-0000-4000-8000-000000000001',
  device: '40000000-0000-4000-8000-000000000001',
  pairing: '50000000-0000-4000-8000-000000000001'
  ,advertiser: '60000000-0000-4000-8000-000000000001'
  ,campaign: '70000000-0000-4000-8000-000000000001'
  ,creative: '80000000-0000-4000-8000-000000000001'
  ,targeting: '90000000-0000-4000-8000-000000000001'
  ,deviceCredential: 'a0000000-0000-4000-8000-000000000001'
  ,workSession: 'b0000000-0000-4000-8000-000000000001'
  ,rideSession: 'c0000000-0000-4000-8000-000000000001'
  ,playbackStarted: 'd0000000-0000-4000-8000-000000000001'
  ,playbackCompleted: 'd0000000-0000-4000-8000-000000000002'
  ,impression: 'e0000000-0000-4000-8000-000000000001'
  ,sessionValidation: 'f0000000-0000-4000-8000-000000000001'
  ,qrCode: 'a1000000-0000-4000-8000-000000000001'
  ,offer: 'a2000000-0000-4000-8000-000000000001'
  ,coupon: 'a3000000-0000-4000-8000-000000000001'
  ,earning: 'a4000000-0000-4000-8000-000000000001'
  ,spend: 'a5000000-0000-4000-8000-000000000001'
  ,fraudFlag: 'a6000000-0000-4000-8000-000000000001'
  ,supportTicket: 'a7000000-0000-4000-8000-000000000001'
  ,notification: 'a8000000-0000-4000-8000-000000000001'
  ,payment: 'a9000000-0000-4000-8000-000000000001'
  ,payout: 'aa000000-0000-4000-8000-000000000001'
};

async function main() {
  const passwordHash = await hash('RidesAdsDemo123!');
  const roleCodes = ['ADMIN','SUPER_ADMIN','SUPPORT_AGENT','DRIVER','ADVERTISER','ADVERTISER_MEMBER'];
  const roles = await Promise.all(roleCodes.map(code => db.role.upsert({ where: { code }, update: {}, create: { code, name: code.toLowerCase().replaceAll('_',' ') } })));
  const permissions = await Promise.all([
    ['driver.profile.write','Maintain driver onboarding information'],
    ['driver.verification.review','Review driver verification records'],
    ['device.pair','Pair a passenger display device'],
    ['audit.read','Read administrative audit records']
  ].map(([code, description]) => db.permission.upsert({ where: { code }, update: { description }, create: { code, description } })));
  for (const role of roles.filter(role => ['ADMIN','SUPER_ADMIN'].includes(role.code))) {
    for (const permission of permissions) await db.rolePermission.upsert({ where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } }, update: {}, create: { roleId: role.id, permissionId: permission.id } });
  }
  const users = new Map<string, { id: string }>();
  for (const [email, roleCode] of [['admin@ridesads.local','ADMIN'],['driver@ridesads.local','DRIVER'],['advertiser@ridesads.local','ADVERTISER']] as const) {
    const user = await db.user.upsert({ where: { email }, update: { status: 'ACTIVE', emailVerifiedAt: new Date(), passwordHash }, create: { email, passwordHash, status: 'ACTIVE', emailVerifiedAt: new Date() } });
    users.set(roleCode, user);
    const role = roles.find(item => item.code === roleCode)!;
    await db.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: role.id } }, update: {}, create: { userId: user.id, roleId: role.id } });
  }

  const driver = await db.driverProfile.upsert({
    where: { userId: users.get('DRIVER')!.id },
    update: {},
    create: { id: IDS.driverProfile, userId: users.get('DRIVER')!.id, legalFirstName: 'Maya', legalLastName: 'Thompson', phone: '+13125550142', ridesharePlatform: 'UBER', agreementAcceptedAt: new Date(), paymentProfileStatus: 'READY' }
  });
  await db.vehicle.upsert({ where: { id: IDS.vehicle }, update: {}, create: { id: IDS.vehicle, driverId: driver.id, make: 'Toyota', model: 'Highlander', year: 2023, color: 'Midnight Blue', licensePlate: 'DA DEMO', state: 'IL' } });
  await db.driverVerification.upsert({ where: { id: IDS.verification }, update: { status: 'APPROVED' }, create: { id: IDS.verification, driverId: driver.id, status: 'APPROVED', submittedAt: new Date(), reviewedAt: new Date() } });
  const device = await db.device.upsert({ where: { installId: 'ridesads-chicago-tablet-demo' }, update: { driverId: driver.id, status: 'SYNCED' }, create: { id: IDS.device, installId: 'ridesads-chicago-tablet-demo', driverId: driver.id, type: 'DISPLAY_TABLET', name: 'Maya’s passenger tablet', status: 'SYNCED', lastHeartbeatAt: new Date() } });
  await db.devicePairing.upsert({ where: { id: IDS.pairing }, update: {}, create: { id: IDS.pairing, deviceId: device.id, driverId: driver.id, code: '246810', tokenHash: createHash('sha256').update('seed-pairing-token-not-for-production').digest('hex'), expiresAt: new Date('2099-01-01'), pairedAt: new Date() } });
  await db.deviceCredential.upsert({ where: { id: IDS.deviceCredential }, update: {}, create: { id: IDS.deviceCredential, deviceId: device.id, tokenHash: createHash('sha256').update('ridesads-display-demo-token').digest('hex') } });

  const zones = [
    ['O’Hare Airport','AIRPORT',[-87.9073,41.9742]],
    ['Downtown Chicago','DOWNTOWN',[-87.6298,41.8781]],
    ['River North','DISTRICT',[-87.6340,41.8924]],
    ['Wrigleyville','DISTRICT',[-87.6553,41.9484]]
  ] as const;
  for (const [index, [name, kind, coordinates]] of zones.entries()) {
    const id = `00000000-0000-4000-8000-${String(index + 1).padStart(12,'0')}`;
    await db.geofence.upsert({ where: { id }, update: { name }, create: { id, name, kind, city: 'Chicago', state: 'IL', geoJson: { type: 'Point', coordinates } } });
    await db.$executeRaw`UPDATE "Geofence" SET "geometry" = ST_SetSRID(ST_Point(${coordinates[0]}, ${coordinates[1]}), 4326)::geography WHERE "id" = ${id}::uuid`;
  }

  const advertiser = await db.advertiser.upsert({ where: { id: IDS.advertiser }, update: {}, create: { id: IDS.advertiser, name: 'Lakefront Coffee Co.', legalName: 'Lakefront Coffee Company LLC', website: 'https://example.com' } });
  await db.advertiserMember.upsert({ where: { advertiserId_userId: { advertiserId: advertiser.id, userId: users.get('ADVERTISER')!.id } }, update: { role: 'OWNER' }, create: { advertiserId: advertiser.id, userId: users.get('ADVERTISER')!.id, role: 'OWNER' } });
  await db.wallet.upsert({ where: { advertiserId: advertiser.id }, update: {}, create: { advertiserId: advertiser.id } });
  const creative = await db.creative.upsert({ where: { id: IDS.creative }, update: { approvalStatus: 'APPROVED' }, create: { id: IDS.creative, advertiserId: advertiser.id, name: 'Free cold brew upgrade', format: 'QR_OFFER', destinationUrl: 'https://example.com/offers/cold-brew', approvalStatus: 'APPROVED', moderationStatus: 'REVIEWED' } });
  const campaign = await db.campaign.upsert({ where: { id: IDS.campaign }, update: { status: 'APPROVED' }, create: { id: IDS.campaign, advertiserId: advertiser.id, name: 'Chicago Summer Welcome', status: 'APPROVED', budgetCents: 2500000, startsAt: new Date('2026-06-01'), endsAt: new Date('2026-09-30'), submittedAt: new Date(), reviewedAt: new Date(), priority: 100 } });
  await db.campaignCreative.upsert({ where: { campaignId_creativeId: { campaignId: campaign.id, creativeId: creative.id } }, update: {}, create: { campaignId: campaign.id, creativeId: creative.id } });
  await db.targetingRule.upsert({ where: { id: IDS.targeting }, update: {}, create: { id: IDS.targeting, campaignId: campaign.id, type: 'GEOFENCE', config: { geofenceId: '00000000-0000-4000-8000-000000000002' } } });
  const workSession=await db.driverWorkSession.upsert({where:{id:IDS.workSession},update:{},create:{id:IDS.workSession,driverId:driver.id,startedAt:new Date('2026-07-11T15:00:00Z'),endedAt:new Date('2026-07-11T17:00:00Z')}});
  const rideSession=await db.passengerRideSession.upsert({where:{id:IDS.rideSession},update:{},create:{id:IDS.rideSession,workSessionId:workSession.id,displayDeviceId:device.id,status:'VERIFIED',startedAt:new Date('2026-07-11T15:20:00Z'),endedAt:new Date('2026-07-11T15:42:00Z'),distanceMeters:6800,averageSpeedKph:18.5,validationScore:95}});
  await db.displayTelemetryEvent.upsert({where:{idempotencyKey:'demo-playback-started'},update:{},create:{id:IDS.playbackStarted,deviceId:device.id,rideSessionId:rideSession.id,idempotencyKey:'demo-playback-started',type:'PLAYBACK_STARTED',occurredAt:new Date('2026-07-11T15:25:00Z'),payload:{campaignId:campaign.id,creativeId:creative.id,contentId:`ad-${campaign.id}-${creative.id}`}}});
  const completed=await db.displayTelemetryEvent.upsert({where:{idempotencyKey:'demo-playback-completed'},update:{},create:{id:IDS.playbackCompleted,deviceId:device.id,rideSessionId:rideSession.id,idempotencyKey:'demo-playback-completed',type:'PLAYBACK_COMPLETED',occurredAt:new Date('2026-07-11T15:25:12Z'),payload:{campaignId:campaign.id,creativeId:creative.id,contentId:`ad-${campaign.id}-${creative.id}`}}});
  await db.impression.upsert({where:{sourceEventId:completed.id},update:{},create:{id:IDS.impression,sessionId:rideSession.id,campaignId:campaign.id,creativeId:creative.id,sourceEventId:completed.id,idempotencyKey:`impression:${completed.id}`,qualified:true,visibleMillis:12000,occurredAt:completed.occurredAt,evidence:{foregroundRatio:1,sessionOutcome:'VERIFIED',minimumMillis:5000}}});
  await db.sessionValidation.upsert({where:{id:IDS.sessionValidation},update:{},create:{id:IDS.sessionValidation,sessionId:rideSession.id,score:95,outcome:'VERIFIED',signals:{durationSeconds:1320,distanceMeters:6800,heartbeatCount:40,foregroundRatio:1,completedPlaybacks:3,maximumGapSeconds:35,overlapping:false}}});
  await db.systemSetting.upsert({where:{key:'session.validation'},update:{},create:{key:'session.validation',value:{minimumDurationSeconds:60,minimumDistanceMeters:200,minimumForegroundRatio:.8,verifiedThreshold:70,flaggedThreshold:40,minimumImpressionMillis:5000}}});
  await db.systemSetting.upsert({where:{key:'ledger.rates'},update:{},create:{key:'ledger.rates',value:{driverCentsPerQualifiedImpression:15,advertiserCentsPerQualifiedImpression:25}}});
  const qr=await db.qRCode.upsert({where:{code:'DEMOCOFFEE'},update:{},create:{id:IDS.qrCode,code:'DEMOCOFFEE',campaignId:campaign.id,creativeId:creative.id,destinationUrl:'https://example.com/offers/cold-brew',redemptionLimit:500}});
  const offer=await db.offer.upsert({where:{qrCodeId:qr.id},update:{},create:{id:IDS.offer,campaignId:campaign.id,qrCodeId:qr.id,title:'Free cold brew upgrade',terms:'One per customer. Valid at participating Chicago locations.',redemptionLimit:500}});
  await db.coupon.upsert({where:{code:'CHICAGOBREW'},update:{},create:{id:IDS.coupon,offerId:offer.id,code:'CHICAGOBREW',maxUses:500}});
  await db.driverEarningsLedger.upsert({where:{idempotencyKey:`earning:impression:${completed.id}`},update:{},create:{id:IDS.earning,driverId:driver.id,sessionId:rideSession.id,impressionId:IDS.impression,referenceType:'QUALIFIED_IMPRESSION',referenceId:IDS.impression,amountCents:15n,currency:'USD',status:'VERIFIED',type:'IMPRESSION_EARNING',idempotencyKey:`earning:impression:${completed.id}`}});
  await db.advertiserSpendLedger.upsert({where:{idempotencyKey:`spend:impression:${completed.id}`},update:{},create:{id:IDS.spend,advertiserId:advertiser.id,campaignId:campaign.id,impressionId:IDS.impression,referenceType:'QUALIFIED_IMPRESSION',referenceId:IDS.impression,amountCents:25n,currency:'USD',type:'IMPRESSION_SPEND',idempotencyKey:`spend:impression:${completed.id}`}});
  const fraudRules=[['MISSING_HEARTBEAT',25],['STATIONARY_PLAYBACK',30],['SCREEN_OFF_PLAYBACK',30],['OVERLAPPING_SESSIONS',50],['IMPOSSIBLE_SPEED',60],['TIMESTAMP_GAPS',20],['EMULATOR_SIGNAL',15],['DEVICE_REUSE',40]] as const;
  for(const [code,weight] of fraudRules)await db.fraudRule.upsert({where:{code},update:{weight},create:{code,enabled:true,weight,config:{}}});
  const gapRule=await db.fraudRule.findUniqueOrThrow({where:{code:'TIMESTAMP_GAPS'}});
  await db.fraudFlag.upsert({where:{dedupeKey:`SESSION:${rideSession.id}:TIMESTAMP_GAPS`},update:{},create:{id:IDS.fraudFlag,subjectType:'PASSENGER_SESSION',subjectId:rideSession.id,dedupeKey:`SESSION:${rideSession.id}:TIMESTAMP_GAPS`,ruleId:gapRule.id,riskScore:20,signals:{maximumGapSeconds:360,status:'demo review item'}}});
  await db.supportTicket.upsert({where:{id:IDS.supportTicket},update:{},create:{id:IDS.supportTicket,requesterUserId:users.get('DRIVER')!.id,category:'DEVICE',priority:'NORMAL',status:'OPEN',subject:'Passenger tablet briefly went offline',messages:{create:{authorUserId:users.get('DRIVER')!.id,body:'The display reconnected, but I would like help checking its status.'}}}});
  await db.notification.upsert({where:{id:IDS.notification},update:{},create:{id:IDS.notification,userId:users.get('DRIVER')!.id,type:'EARNINGS_VERIFIED',channel:'IN_APP',status:'DELIVERED',payload:{sessionId:rideSession.id,amountCents:15},deliveredAt:new Date()}});
  const wallet=await db.wallet.findUniqueOrThrow({where:{advertiserId:advertiser.id}});
  await db.payment.upsert({where:{idempotencyKey:'demo-wallet-funding'},update:{},create:{id:IDS.payment,advertiserId:advertiser.id,walletId:wallet.id,provider:'mock',providerPaymentId:'mock-demo-wallet-funding',amountCents:5000000n,currency:'USD',status:'SUCCEEDED',type:'WALLET_FUNDING',idempotencyKey:'demo-wallet-funding'}});
  await db.payout.upsert({where:{idempotencyKey:'demo-manual-payout'},update:{},create:{id:IDS.payout,driverId:driver.id,provider:'manual',amountCents:15n,currency:'USD',status:'PENDING_APPROVAL',idempotencyKey:'demo-manual-payout'}});
}

main().finally(() => db.$disconnect());
