import {PrismaClient} from '@prisma/client';const db=new PrismaClient();
const samples=[
{name:'The Quiet Confidence',description:'A relaxed portrait that feels composed and authentic.',bodyPositioning:'Turn your body slightly away from the camera and bring your weight onto your back foot.',handPlacement:'Let one hand rest naturally near your waist; keep the other relaxed.',facialExpression:'Soften your eyes and offer a gentle, confident expression.',cameraAngle:'Eye level, medium portrait, soft natural light.',tips:'Keep shoulders relaxed and breathe out just before the photo.',difficulty:'EASY',minPeople:1,maxPeople:1,occasions:['casual','professional'],outfitTypes:['casual','formal'],locations:['studio','outdoor'],moods:['confident','natural'],styles:['minimalist','elegant'],imageUrl:'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85'},
{name:'Golden Hour Walk',description:'A candid couple pose with movement and connection.',bodyPositioning:'Walk slowly side by side, close enough for your shoulders to brush.',handPlacement:'Hold hands loosely or let one partner link an arm.',facialExpression:'Look at each other and smile naturally.',cameraAngle:'Shoot from a slight distance at eye level during golden hour.',tips:'Take several steps instead of freezing in one position.',difficulty:'EASY',minPeople:2,maxPeople:2,occasions:['wedding','casual','anniversary'],outfitTypes:['formal','traditional','casual'],locations:['outdoor','garden'],moods:['romantic','natural'],styles:['romantic','cinematic'],imageUrl:'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=85'},
{name:'The Graduate',description:'A celebratory graduation portrait with a clear focal point.',bodyPositioning:'Stand tall with one foot slightly forward and shoulders open.',handPlacement:'Hold your graduation cap or certificate at waist height.',facialExpression:'Smile with confidence and look toward the camera.',cameraAngle:'Slightly below eye level for a confident full-body frame.',tips:'Keep the certificate visible and avoid covering your face.',difficulty:'EASY',minPeople:1,maxPeople:4,occasions:['graduation'],outfitTypes:['formal','traditional'],locations:['campus','outdoor'],moods:['confident','joyful'],styles:['elegant','natural'],imageUrl:'/images/graduation.svg'},
{name:'Editorial Stance',description:'A fashion-forward pose built around clean lines.',bodyPositioning:'Place one foot forward, angle your hips slightly and lengthen your posture.',handPlacement:'One hand at the hip; keep fingers soft and natural.',facialExpression:'Use a calm expression and look just past the lens.',cameraAngle:'Full-body portrait with a slightly low camera angle.',tips:'Create space between your arms and torso for a cleaner silhouette.',difficulty:'MEDIUM',minPeople:1,maxPeople:1,occasions:['fashion','professional'],outfitTypes:['formal','casual'],locations:['studio','urban'],moods:['confident','creative'],styles:['editorial','minimalist'],imageUrl:'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=700&q=85'},
{name:'The In-between',description:'A joyful group pose that captures real interaction.',bodyPositioning:'Stand close together and lean slightly toward the center.',handPlacement:'Rest hands naturally on shoulders or link arms where comfortable.',facialExpression:'Talk, laugh, or look at one another rather than holding a fixed smile.',cameraAngle:'Wide frame at eye level to include everyone.',tips:'Take a few frames while the group is moving and laughing.',difficulty:'EASY',minPeople:3,maxPeople:8,occasions:['birthday','casual','celebration'],outfitTypes:['casual','traditional'],locations:['outdoor','garden'],moods:['joyful','natural'],styles:['natural','creative'],imageUrl:'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=85'}
];
async function main(){
  const existingPoses = await db.pose.count();
  if (existingPoses === 0) {
    for (const p of samples) {
      await db.pose.create({
        data: {
          ...p,
          occasions: JSON.stringify(p.occasions),
          outfitTypes: JSON.stringify(p.outfitTypes),
          locations: JSON.stringify(p.locations),
          moods: JSON.stringify(p.moods),
          styles: JSON.stringify(p.styles),
        },
      });
    }
  }
  for (const p of [
    { code: 'FREE', name: 'Free', price: 0, features: ['Explore basic poses', 'Limited recommendations'], quotas: { recommendations: 3 } },
    { code: 'PREMIUM', name: 'Premium', price: 199, features: ['Personalized recommendations', 'Unlimited favorites', 'Detailed instructions'], quotas: { recommendations: 100 } },
    { code: 'PRO', name: 'Professional', price: 499, features: ['Everything in Premium', 'Professional collections', 'Group inspiration'], quotas: { recommendations: 500 } },
  ]) {
    await db.subscriptionPlan.upsert({
      where: { code: p.code },
      create: { ...p, features: JSON.stringify(p.features), quotas: JSON.stringify(p.quotas) },
      update: {},
    });
  }
}
main().finally(() => db.$disconnect());
