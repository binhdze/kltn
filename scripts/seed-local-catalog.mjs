// Explicit, repeatable development seed. Never runs automatically in production.
import { mockHotels, mockTours, mockActivities, mockCombos, mockFlights, mockTrains, mockBuses } from '../src/services/mockData.js';
import { TRAVEL_GUIDES, GUIDE_CATEGORIES } from '../src/services/travelGuideData.js';
const base = process.env.SEED_API_URL || 'http://localhost:4000/api';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Local database only');
async function api(path, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(base + path, {method, headers:{'Content-Type':'application/json',...(token ? {Authorization:`Bearer ${token}`} : {})},body:body ? JSON.stringify(body) : undefined});
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  return response.json();
}
const admin = (await api('/auth/login',null,{identifier:'admin@test.com',password:process.env.SEED_PASSWORD || '123456'})).access_token;
const partner = (await api('/auth/login',null,{identifier:'partner@test.com',password:process.env.SEED_PASSWORD || '123456'})).access_token;
const existing = (await api('/partner/services?size=100',partner)).content;
const airportSlug = 'local-sample-airport-transfer';
if (!existing.some(s => s.slug === airportSlug)) {
  const transfer = await api('/partner/services',partner,{
    slug:airportSlug,type:'bus',categoryExtra:'airport',name:'Xe đưa đón sân bay Tân Sơn Nhất - Trung tâm TP.HCM',
    location:'TP. Hồ Chí Minh',originCity:'Sân bay Tân Sơn Nhất',destinationCity:'Trung tâm TP.HCM',
    price:250000,description:'Dữ liệu mẫu kiểm thử đặt xe 4 chỗ, không phải chuyến xe thương mại.',
    imagesJson:'["https://images.unsplash.com/photo-1761397300888-348e0dbdcc09?auto=format&fit=crop&w=1400&q=80"]',amenitiesJson:'["AC"]',
  });
  await api(`/admin/services/${transfer.public_id}/approve`,admin,{});
}
let created = 0;
for (const [type,rows] of Object.entries({hotel:mockHotels,tour:mockTours,activity:mockActivities,combo:mockCombos,flight:mockFlights,train:mockTrains,bus:mockBuses})) {
  for (const item of rows) {
    const slug = `local-sample-${item.id}`;
    if (existing.some(s=>s.slug===slug)) continue;
    const service = await api('/partner/services',partner,{
      slug,type,name:item.name || `${item.airline || item.trainName || item.busName || item.operator || type}: ${item.originCity} - ${item.destinationCity}`,location:item.location || `${item.originCity || ''} - ${item.destinationCity || ''}`,
      description:item.description,price:item.price,originalPrice:item.originalPrice,featured:!!item.featured,
      imagesJson:JSON.stringify(item.images || []),amenitiesJson:JSON.stringify(item.amenities || []),
      includesJson:JSON.stringify(item.includes || []),tagsJson:JSON.stringify(item.tags || []),
      duration:item.duration,originCity:item.originCity,destinationCity:item.destinationCity,
      airline:item.airline,operator:item.operator,departureTime:item.departureTime,arrivalTime:item.arrivalTime,
    });
    await api(`/admin/services/${service.public_id}/approve`,admin,{});
    if(type==='hotel') await api(`/partner/services/${service.id}/rooms`,partner,{
      roomType:'Standard',bedType:'Giường đôi',beds:1,maxGuests:2,price:item.price,available:5,amenitiesJson:'["wifi","AC"]',
    });
    created++;
  }
}
const cats = await api('/guide-categories');
for(const c of GUIDE_CATEGORIES.filter(c=>c.id!=='all')) {
  if (!cats.some(e=>e.code===c.id)) cats.push(await api('/admin/guide-categories',admin,{code:c.id,label:c.label,icon:c.icon,color:c.color}));
}
const guides = (await api('/guides?size=100')).content;
let articles = 0;
for(const g of TRAVEL_GUIDES) {
  if(guides.some(e=>e.slug===g.slug)) continue;
  await api('/admin/guides',admin,{
    slug:g.slug,title:g.title,excerpt:g.excerpt,categoryId:cats.find(c=>c.code===g.category)?.id,
    heroImage:g.heroImage,tagsJson:JSON.stringify(g.tags),sectionsJson:JSON.stringify(g.sections),
    galleryJson:JSON.stringify(g.gallery),readTime:g.readTime,featured:g.id<=4,status:'published',
    publishedAt:g.publishedAt+'T00:00:00',
  }); articles++;
}
console.log(`Added ${created} sample services and ${articles} articles to local MySQL. Existing records preserved.`);
