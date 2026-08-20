import {
  db,
  krishokCardsTable,
  droneTable,
  marketPricesTable,
  animalHealthTable,
  sensorReadingsTable,
  irrigationTable,
  consultantsTable,
  productsTable,
  questionsTable,
  answersTable,
} from "@workspace/db";
import { count } from "drizzle-orm";

async function isEmpty(table: any): Promise<boolean> {
  const [row] = await db.select({ count: count() }).from(table);
  return !row || row.count === 0;
}

// ── Krishok Cards ─────────────────────────────────────────────────────────
const DEMO_CARDS = [
  { cardNumber: "1234567890123456", farmerName: "Mohammad Ali", farmerNameBn: "মোহাম্মদ আলী", fatherName: "Abdul Karim", nidNumber: "1234567890", district: "ময়মনসিংহ", upazila: "ত্রিশাল", village: "কানিহারী", phone: "01711234567", landSize: 2.5, cropTypes: JSON.stringify(["ধান", "পাট", "সবজি"]), status: "active", issuedAt: new Date("2024-01-15") },
  { cardNumber: "9876543210987654", farmerName: "Rahima Begum", farmerNameBn: "রহিমা বেগম", fatherName: "Abdul Haque", nidNumber: "9876543210", district: "রাজশাহী", upazila: "পুঠিয়া", village: "বাগমারা", phone: "01819876543", landSize: 1.8, cropTypes: JSON.stringify(["আম", "লিচু", "সরিষা"]), status: "active", issuedAt: new Date("2024-03-20") },
  { cardNumber: "1111222233334444", farmerName: "Kamal Hossain", farmerNameBn: "কামাল হোসেন", fatherName: "Nurul Islam", nidNumber: "1111222233", district: "ঢাকা", upazila: "সাভার", village: "হেমায়েতপুর", phone: "01612345678", landSize: 0.75, cropTypes: JSON.stringify(["সবজি", "ফুল", "ধান"]), status: "active", issuedAt: new Date("2024-06-01") },
  { cardNumber: "5555666677778888", farmerName: "Fatema Khatun", farmerNameBn: "ফাতেমা খাতুন", fatherName: "Sirajul Islam", nidNumber: "5555666677", district: "বরিশাল", upazila: "বাকেরগঞ্জ", village: "রঙ্গশ্রী", phone: "01755556666", landSize: 3.2, cropTypes: JSON.stringify(["ধান", "পেঁয়াজ", "মরিচ"]), status: "active", issuedAt: new Date("2024-02-10") },
  { cardNumber: "2468135790246813", farmerName: "Rahim Uddin", farmerNameBn: "রহিম উদ্দিন", fatherName: "Mofizur Rahman", nidNumber: "2468135790", district: "রংপুর", upazila: "মিঠাপুকুর", village: "পায়রাবন্দ", phone: "01924681357", landSize: 4.5, cropTypes: JSON.stringify(["আলু", "গম", "ভুট্টা"]), status: "active", issuedAt: new Date("2023-12-05") },
];

// ── Consultants (৬ জন) ────────────────────────────────────────────────────
const DEMO_CONSULTANTS = [
  { name: "Dr. Mahmudul Hassan", nameBn: "ড. মাহমুদুল হাসান", specialization: "Crop Disease & Plant Pathology", specializationBn: "ফসলের রোগ ও উদ্ভিদ রোগতত্ত্ব", district: "ময়মনসিংহ", experience: 18, rating: 4.9, totalSessions: 342, available: true, fee: 500, imageUrl: null },
  { name: "Dr. Farida Begum", nameBn: "ড. ফরিদা বেগম", specialization: "Soil Science & Fertilizer Management", specializationBn: "মৃত্তিকা বিজ্ঞান ও সার ব্যবস্থাপনা", district: "রাজশাহী", experience: 14, rating: 4.8, totalSessions: 218, available: true, fee: 450, imageUrl: null },
  { name: "Md. Zahirul Islam", nameBn: "মো. জাহিরুল ইসলাম", specialization: "Irrigation & Water Management", specializationBn: "সেচ ও পানি ব্যবস্থাপনা", district: "কুমিল্লা", experience: 12, rating: 4.7, totalSessions: 175, available: true, fee: 400, imageUrl: null },
  { name: "Dr. Anisur Rahman", nameBn: "ড. আনিসুর রহমান", specialization: "Agronomy & Crop Production", specializationBn: "শস্যবিজ্ঞান ও ফসল উৎপাদন", district: "ঢাকা", experience: 22, rating: 4.9, totalSessions: 510, available: false, fee: 600, imageUrl: null },
  { name: "Sultana Nahar", nameBn: "সুলতানা নাহার", specialization: "Organic Farming & Pest Control", specializationBn: "জৈব কৃষি ও কীটপতঙ্গ নিয়ন্ত্রণ", district: "বরিশাল", experience: 9, rating: 4.6, totalSessions: 128, available: true, fee: 350, imageUrl: null },
  { name: "Dr. Kabirul Haque", nameBn: "ড. কবিরুল হক", specialization: "Livestock & Veterinary Science", specializationBn: "পশুপালন ও পশু চিকিৎসা বিজ্ঞান", district: "রংপুর", experience: 16, rating: 4.8, totalSessions: 289, available: true, fee: 500, imageUrl: null },
];

// ── Products (১২টি) ──────────────────────────────────────────────────────
const DEMO_PRODUCTS = [
  { name: "Miniket Rice", nameBn: "মিনিকেট চাল", category: "grain", price: 68, unit: "কেজি", quantity: 500, district: "ময়মনসিংহ", sellerName: "মোহাম্মদ আলী", sellerPhone: "01711234567", description: "তাজা মিনিকেট চাল, নিজের জমি থেকে উৎপাদিত", isOrganic: false },
  { name: "BR-28 Rice (Paddy)", nameBn: "বোরো ধান BR-28", category: "grain", price: 28, unit: "কেজি", quantity: 1200, district: "ময়মনসিংহ", sellerName: "রহিম উদ্দিন", sellerPhone: "01924681357", description: "উচ্চ ফলনশীল বোরো ধান, সরাসরি কৃষক থেকে", isOrganic: false },
  { name: "Organic Vegetables Pack", nameBn: "জৈব সবজি প্যাক", category: "vegetable", price: 120, unit: "কেজি", quantity: 80, district: "ঢাকা", sellerName: "কামাল হোসেন", sellerPhone: "01612345678", description: "মিশ্র জৈব সবজি — টমেটো, বেগুন, লাউ, শিম", isOrganic: true },
  { name: "Fazli Mango", nameBn: "ফজলি আম", category: "fruit", price: 80, unit: "কেজি", quantity: 300, district: "রাজশাহী", sellerName: "রহিমা বেগম", sellerPhone: "01819876543", description: "রাজশাহীর বিখ্যাত ফজলি আম, সরাসরি বাগান থেকে", isOrganic: false },
  { name: "Tori-7 Mustard", nameBn: "টরি-৭ সরিষা", category: "oilseed", price: 90, unit: "কেজি", quantity: 150, district: "রাজশাহী", sellerName: "রহিমা বেগম", sellerPhone: "01819876543", description: "উচ্চ তেল সমৃদ্ধ টরি-৭ সরিষা", isOrganic: false },
  { name: "Granola Potato", nameBn: "গ্র্যান্যুলা আলু", category: "vegetable", price: 25, unit: "কেজি", quantity: 2000, district: "রংপুর", sellerName: "রহিম উদ্দিন", sellerPhone: "01924681357", description: "রংপুরের গ্র্যান্যুলা আলু, তাজা ও মান সম্পন্ন", isOrganic: false },
  { name: "Red Onion", nameBn: "লাল পেঁয়াজ", category: "vegetable", price: 65, unit: "কেজি", quantity: 400, district: "বরিশাল", sellerName: "ফাতেমা খাতুন", sellerPhone: "01755556666", description: "তীক্ষ্ণ স্বাদের লাল পেঁয়াজ, দীর্ঘ সংরক্ষণযোগ্য", isOrganic: false },
  { name: "Green Chili", nameBn: "কাঁচা মরিচ", category: "spice", price: 150, unit: "কেজি", quantity: 200, district: "বরিশাল", sellerName: "ফাতেমা খাতুন", sellerPhone: "01755556666", description: "ঝাল কাঁচা মরিচ, সতেজ ও তাজা", isOrganic: true },
  { name: "Jute (Tosha)", nameBn: "তোষা পাট", category: "fiber", price: 4500, unit: "মণ", quantity: 120, district: "ময়মনসিংহ", sellerName: "মোহাম্মদ আলী", sellerPhone: "01711234567", description: "উচ্চ মানের তোষা পাট, গ্রেড A", isOrganic: false },
  { name: "Hybrid Maize", nameBn: "হাইব্রিড ভুট্টা", category: "grain", price: 28, unit: "কেজি", quantity: 900, district: "রংপুর", sellerName: "রহিম উদ্দিন", sellerPhone: "01924681357", description: "উন্নত জাতের হাইব্রিড ভুট্টা, পশু খাদ্য উপযোগী", isOrganic: false },
  { name: "Organic Tomato", nameBn: "জৈব টমেটো", category: "vegetable", price: 45, unit: "কেজি", quantity: 350, district: "ঢাকা", sellerName: "কামাল হোসেন", sellerPhone: "01612345678", description: "কীটনাশকমুক্ত জৈব টমেটো, ভিটামিন সমৃদ্ধ", isOrganic: true },
  { name: "Masoor Dal", nameBn: "মসুর ডাল", category: "pulse", price: 135, unit: "কেজি", quantity: 250, district: "কুমিল্লা", sellerName: "আবুল কাশেম", sellerPhone: "01811223344", description: "দেশী মসুর ডাল, প্রোটিন সমৃদ্ধ", isOrganic: false },
];

// ── Community Questions ───────────────────────────────────────────────────
const DEMO_QUESTIONS = [
  { title: "ধানের পাতা হলুদ হয়ে যাচ্ছে, কী করব?", body: "আমার বোরো ধানের পাতা নিচ থেকে হলুদ হয়ে যাচ্ছে। গাছ দুর্বল মনে হচ্ছে। কোন সার দিলে ভালো হবে?", category: "রোগ ও চিকিৎসা", farmerName: "মোহাম্মদ আলী", district: "ময়মনসিংহ", isResolved: true },
  { title: "আমের মুকুল আসছে না, কারণ কী?", body: "এবার আমার আম গাছে মুকুল আসছে না। গত বছর ভালো ফলন হয়েছিল। বিশেষজ্ঞ পরামর্শ চাই।", category: "ফল চাষ", farmerName: "রহিমা বেগম", district: "রাজশাহী", isResolved: true },
  { title: "আলু ক্ষেতে পোকার আক্রমণ হচ্ছে", body: "আমার আলু ক্ষেতে ছোট ছোট পোকা দেখা যাচ্ছে এবং পাতায় ছিদ্র হচ্ছে। কোন কীটনাশক ব্যবহার করব?", category: "কীটপতঙ্গ", farmerName: "রহিম উদ্দিন", district: "রংপুর", isResolved: false },
  { title: "জৈব সার তৈরির পদ্ধতি কী?", body: "আমি রাসায়নিক সারের বদলে জৈব সার ব্যবহার করতে চাই। ঘরে বসে কীভাবে কম্পোস্ট সার তৈরি করব?", category: "সার ব্যবস্থাপনা", farmerName: "কামাল হোসেন", district: "ঢাকা", isResolved: true },
  { title: "সেচের পানিতে লবণের পরিমাণ বেশি, সমাধান?", body: "আমার এলাকায় নলকূপের পানিতে লবণাক্ততা বেশি। এই পানি দিয়ে সেচ দিলে কি ফসলের ক্ষতি হবে?", category: "সেচ ব্যবস্থাপনা", farmerName: "ফাতেমা খাতুন", district: "বরিশাল", isResolved: false },
  { title: "পাট গাছে মোজাইক রোগ দেখা দিয়েছে", body: "আমার পাটের ক্ষেতে পাতায় হলুদ-সবুজ মোজাইক দেখা যাচ্ছে। গাছ ছোট থাকছে এবং পাতা কুঁচকে যাচ্ছে।", category: "রোগ ও চিকিৎসা", farmerName: "মোহাম্মদ আলী", district: "ময়মনসিংহ", isResolved: false },
  { title: "বোরো মৌসুমে কোন ধানের জাত ভালো?", body: "এ বছর বোরো চাষ করব। কোন জাত লাগালে ভালো ফলন পাব? আমার জমি পলি মাটি।", category: "ফসল নির্বাচন", farmerName: "আবুল কাশেম", district: "কুমিল্লা", isResolved: true },
];

const DEMO_ANSWERS = [
  { questionId: 1, body: "পাতা হলুদ হওয়া নাইট্রোজেনের অভাবের লক্ষণ। বিঘাপ্রতি ৮ কেজি ইউরিয়া সার উপরি প্রয়োগ করুন এবং ৫-৭ দিনের মধ্যে পার্থক্য দেখতে পাবেন। পানি নিষ্কাশনও নিশ্চিত করুন।", authorName: "ড. মাহমুদুল হাসান", isExpert: true },
  { questionId: 1, body: "আমিও একই সমস্যায় পড়েছিলাম। ইউরিয়া দেওয়ার পাশাপাশি জিংক সালফেট ব্যবহার করেছিলাম, ভালো কাজ হয়েছে।", authorName: "রহিম মিয়া", isExpert: false },
  { questionId: 2, body: "আমের মুকুল না আসার কারণ সাধারণত অতিরিক্ত নাইট্রোজেন সার এবং অনুকূল তাপমাত্রার অভাব। এখন পটাশ ও ফসফেট সার প্রয়োগ করুন এবং মুকুল আসার সময় (জানুয়ারি-ফেব্রুয়ারি) সেচ বন্ধ রাখুন।", authorName: "ড. ফরিদা বেগম", isExpert: true },
  { questionId: 4, body: "কম্পোস্ট তৈরির সহজ পদ্ধতি: গরু-ছাগলের গোবর, খড়-পাতা, ছাই একসাথে মিশিয়ে ৩-৪ মাস রাখুন। মাঝেমাঝে উল্টেপাল্টে দিন। সম্পূর্ণ পচলে জমিতে ব্যবহার করুন।", authorName: "সুলতানা নাহার", isExpert: true },
  { questionId: 7, body: "বোরো মৌসুমে BRRI dhan28 এবং BRRI dhan29 সবচেয়ে ভালো জাত। পলি মাটিতে BRRI dhan28 দিন — বিঘাপ্রতি ২৫-৩০ মণ ফলন পাবেন।", authorName: "ড. আনিসুর রহমান", isExpert: true },
];

// ── Drones ────────────────────────────────────────────────────────────────
const DEMO_DRONES = [
  { droneId: "AGR-D001", battery: 82, altitude: 45, speed: 12.5, coverageArea: 3.2, lat: 24.747, lon: 90.420, lastMission: "ধান মাঠ পর্যবেক্ষণ", nextMission: "সকাল ৬টা — পাট মাঠ", status: "মিশনে আছে", location: "ময়মনসিংহ" },
  { droneId: "AGR-D002", battery: 65, altitude: 0, speed: 0, coverageArea: 1.8, lat: 24.752, lon: 90.415, lastMission: "সার প্রয়োগ পর্যবেক্ষণ", nextMission: "বিকাল ৪টা — ফসল পরিদর্শন", status: "অপেক্ষায়", location: "ময়মনসিংহ" },
  { droneId: "AGR-D003", battery: 18, altitude: 0, speed: 0, coverageArea: 2.1, lat: 24.755, lon: 90.430, lastMission: "রোগ শনাক্তকরণ — ধানক্ষেত", nextMission: "চার্জের পর", status: "চার্জিং", location: "ত্রিশাল" },
  { droneId: "AGR-D004", battery: 91, altitude: 60, speed: 15.2, coverageArea: 4.5, lat: 24.370, lon: 88.600, lastMission: "আম বাগান পরিদর্শন", nextMission: "সন্ধ্যা ৬টা — ফল পর্যবেক্ষণ", status: "মিশনে আছে", location: "রাজশাহী" },
  { droneId: "AGR-D005", battery: 44, altitude: 0, speed: 0, coverageArea: 1.5, lat: 25.744, lon: 89.275, lastMission: "আলু ক্ষেত পর্যবেক্ষণ", nextMission: "আগামীকাল সকাল", status: "অপেক্ষায়", location: "রংপুর" },
  { droneId: "AGR-D006", battery: 73, altitude: 35, speed: 10.8, coverageArea: 2.8, lat: 22.701, lon: 90.353, lastMission: "ধান ক্ষেত জরিপ", nextMission: "রাত ৮টা — ফ্লাড মনিটরিং", status: "মিশনে আছে", location: "বরিশাল" },
];

// ── Market Prices ─────────────────────────────────────────────────────────
const DEMO_PRICES = [
  { cropName: "ধান (মিনিকেট)", variety: "মিনিকেট", wholesalePrice: 28, retailPrice: 34, marketName: "কারওয়ান বাজার", district: "ঢাকা", trend: "বেশি", volume: 850, unit: "কেজি" },
  { cropName: "ধান (BR-28)", variety: "BR-28", wholesalePrice: 24, retailPrice: 29, marketName: "ময়মনসিংহ হাট", district: "ময়মনসিংহ", trend: "স্থির", volume: 1200, unit: "কেজি" },
  { cropName: "গম", variety: "আনন্দ", wholesalePrice: 32, retailPrice: 38, marketName: "রাজশাহী বাজার", district: "রাজশাহী", trend: "কম", volume: 600, unit: "কেজি" },
  { cropName: "আলু", variety: "গ্র্যান্যুলা", wholesalePrice: 18, retailPrice: 25, marketName: "রংপুর হাট", district: "রংপুর", trend: "কম", volume: 2000, unit: "কেজি" },
  { cropName: "পেঁয়াজ", variety: "লাল তীর", wholesalePrice: 55, retailPrice: 70, marketName: "শ্যামবাজার", district: "ঢাকা", trend: "বেশি", volume: 400, unit: "কেজি" },
  { cropName: "আম (ফজলি)", variety: "ফজলি", wholesalePrice: 65, retailPrice: 80, marketName: "রাজশাহী বাজার", district: "রাজশাহী", trend: "বেশি", volume: 300, unit: "কেজি" },
  { cropName: "পাট", variety: "তোষা পাট", wholesalePrice: 4200, retailPrice: 4800, marketName: "ময়মনসিংহ হাট", district: "ময়মনসিংহ", trend: "স্থির", volume: 150, unit: "মণ" },
  { cropName: "মরিচ", variety: "বগুড়া মরিচ", wholesalePrice: 120, retailPrice: 150, marketName: "বরিশাল বাজার", district: "বরিশাল", trend: "বেশি", volume: 200, unit: "কেজি" },
  { cropName: "সরিষা", variety: "টরি-৭", wholesalePrice: 75, retailPrice: 90, marketName: "রাজশাহী বাজার", district: "রাজশাহী", trend: "স্থির", volume: 180, unit: "কেজি" },
  { cropName: "ভুট্টা", variety: "হাইব্রিড", wholesalePrice: 22, retailPrice: 28, marketName: "রংপুর হাট", district: "রংপুর", trend: "কম", volume: 900, unit: "কেজি" },
  { cropName: "সবজি (টমেটো)", variety: "রোমা", wholesalePrice: 30, retailPrice: 45, marketName: "কারওয়ান বাজার", district: "ঢাকা", trend: "বেশি", volume: 350, unit: "কেজি" },
  { cropName: "ডাল (মসুর)", variety: "বারি মসুর-৫", wholesalePrice: 110, retailPrice: 135, marketName: "চট্টগ্রাম বাজার", district: "চট্টগ্রাম", trend: "স্থির", volume: 250, unit: "কেজি" },
];

// ── Animal Health ──────────────────────────────────────────────────────────
const DEMO_ANIMALS = [
  { animalId: "COW-001", species: "cow", name: "লাল গরু", age: 4, farmerId: "farmer-001", location: "ময়মনসিংহ", temperature: 38.5, heartRate: 65, respiratoryRate: 18, activity: 78, weight: 320, feedIntake: 15, waterIntake: 45, healthScore: 92, status: "সুস্থ", lastVaccination: "FMD টিকা — ২০২৪-০৩", lastCheckup: "২০২৪-০৫-১০" },
  { animalId: "COW-002", species: "cow", name: "কালো গাভী", age: 6, farmerId: "farmer-001", location: "ময়মনসিংহ", temperature: 39.8, heartRate: 88, respiratoryRate: 28, activity: 42, weight: 285, feedIntake: 10, waterIntake: 30, healthScore: 58, status: "বিপদজনক", lastVaccination: "FMD টিকা — ২০২৩-১২", lastCheckup: "২০২৪-০৬-০১", notes: "জ্বর ও শ্বাসকষ্ট লক্ষ্য করা গেছে" },
  { animalId: "GOAT-001", species: "goat", name: "সাদা ছাগল", age: 2, farmerId: "farmer-002", location: "রাজশাহী", temperature: 38.8, heartRate: 75, respiratoryRate: 20, activity: 88, weight: 28, feedIntake: 2.5, waterIntake: 4, healthScore: 95, status: "সুস্থ", lastVaccination: "PPR টিকা — ২০২৪-০২", lastCheckup: "২০২৪-০৪-১৫" },
  { animalId: "GOAT-002", species: "goat", name: "কালো ছাগল", age: 3, farmerId: "farmer-002", location: "রাজশাহী", temperature: 39.2, heartRate: 82, respiratoryRate: 24, activity: 60, weight: 25, feedIntake: 2.0, waterIntake: 3.5, healthScore: 72, status: "সতর্ক", lastVaccination: "PPR টিকা — ২০২৩-১১", lastCheckup: "২০২৪-০৫-২০" },
  { animalId: "BUF-001", species: "buffalo", name: "বড় মহিষ", age: 7, farmerId: "farmer-003", location: "বরিশাল", temperature: 38.3, heartRate: 55, respiratoryRate: 15, activity: 70, weight: 520, feedIntake: 20, waterIntake: 60, healthScore: 88, status: "সুস্থ", lastVaccination: "FMD টিকা — ২০২৪-০৪", lastCheckup: "২০২৪-০৫-০৫" },
  { animalId: "CHK-001", species: "chicken", name: "সোনালি মুরগি", age: 1, farmerId: "farmer-004", location: "রংপুর", temperature: 41.2, heartRate: 350, respiratoryRate: 28, activity: 85, weight: 1.8, feedIntake: 0.12, waterIntake: 0.25, healthScore: 90, status: "সুস্থ", lastVaccination: "Newcastle ভ্যাকসিন — ২০২৪-০৫", lastCheckup: "২০২৪-০৫-২৮" },
  { animalId: "CHK-002", species: "chicken", name: "লেয়ার মুরগি", age: 2, farmerId: "farmer-004", location: "রংপুর", temperature: 42.1, heartRate: 380, respiratoryRate: 35, activity: 40, weight: 1.6, feedIntake: 0.08, waterIntake: 0.18, healthScore: 55, status: "রোগাক্রান্ত", lastVaccination: "Newcastle ভ্যাকসিন — ২০২৩-১২", lastCheckup: "২০২৪-০৬-০২", notes: "খাওয়া কমে গেছে, মল পরীক্ষা করান" },
];

// ── Sensor Readings ────────────────────────────────────────────────────────
const DEMO_SENSORS = [
  { deviceId: "rover-001", sensorType: "soil_moisture", value: 62, unit: "%", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "ph", value: 6.8, unit: "pH", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "salinity", value: 1.2, unit: "dS/m", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "tds", value: 420, unit: "ppm", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "oxygen", value: 7.8, unit: "mg/L", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "turbidity", value: 2.1, unit: "NTU", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "water_level", value: 74, unit: "%", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
  { deviceId: "rover-001", sensorType: "temperature", value: 31.5, unit: "°C", location: "ময়মনসিংহ", lat: 24.747, lon: 90.420 },
];

// ── Irrigation Zones ───────────────────────────────────────────────────────
const DEMO_IRRIGATION = [
  { fieldId: "zone-A", cropType: "ধান", scheduleType: "স্বয়ংক্রিয়", startTime: "06:00", duration: 45, waterAmount: 350, soilMoistureThreshold: 40, nextRun: "০৬:০০ আগামীকাল", isActive: true, status: "সক্রিয়", location: "ময়মনসিংহ" },
  { fieldId: "zone-B", cropType: "সবজি", scheduleType: "নির্ধারিত", startTime: "05:30", duration: 30, waterAmount: 180, soilMoistureThreshold: 50, nextRun: "০৫:৩০ আগামীকাল", isActive: true, status: "সক্রিয়", location: "ময়মনসিংহ" },
  { fieldId: "zone-C", cropType: "আলু", scheduleType: "ম্যানুয়াল", startTime: "07:00", duration: 60, waterAmount: 420, soilMoistureThreshold: 35, nextRun: "অপেক্ষায়", isActive: false, status: "বন্ধ", location: "রংপুর" },
  { fieldId: "zone-D", cropType: "পাট", scheduleType: "স্বয়ংক্রিয়", startTime: "06:30", duration: 40, waterAmount: 280, soilMoistureThreshold: 45, nextRun: "০৬:৩০ আগামীকাল", isActive: true, status: "সক্রিয়", location: "ময়মনসিংহ" },
];

export async function seedDemoData() {
  try {
    if (await isEmpty(krishokCardsTable)) {
      await db.insert(krishokCardsTable).values(DEMO_CARDS);
      console.log(`[seed] ✓ ${DEMO_CARDS.length} krishok cards`);
    } else {
      console.log("[seed] krishok_cards already seeded — skipping");
    }

    if (await isEmpty(consultantsTable)) {
      await db.insert(consultantsTable).values(DEMO_CONSULTANTS);
      console.log(`[seed] ✓ ${DEMO_CONSULTANTS.length} consultants`);
    }

    if (await isEmpty(productsTable)) {
      await db.insert(productsTable).values(DEMO_PRODUCTS);
      console.log(`[seed] ✓ ${DEMO_PRODUCTS.length} products`);
    }

    if (await isEmpty(questionsTable)) {
      const insertedQuestions = await db.insert(questionsTable).values(DEMO_QUESTIONS).returning();
      console.log(`[seed] ✓ ${insertedQuestions.length} community questions`);

      // Insert answers with correct question IDs
      const answersToInsert = DEMO_ANSWERS.map(a => ({
        ...a,
        questionId: insertedQuestions[a.questionId - 1]?.id ?? insertedQuestions[0].id,
      }));
      await db.insert(answersTable).values(answersToInsert);
      console.log(`[seed] ✓ ${answersToInsert.length} answers`);
    }

    if (await isEmpty(droneTable)) {
      await db.insert(droneTable).values(DEMO_DRONES);
      console.log(`[seed] ✓ ${DEMO_DRONES.length} drones`);
    }

    if (await isEmpty(marketPricesTable)) {
      await db.insert(marketPricesTable).values(DEMO_PRICES);
      console.log(`[seed] ✓ ${DEMO_PRICES.length} market prices`);
    }

    if (await isEmpty(animalHealthTable)) {
      await db.insert(animalHealthTable).values(DEMO_ANIMALS);
      console.log(`[seed] ✓ ${DEMO_ANIMALS.length} animals`);
    }

    if (await isEmpty(sensorReadingsTable)) {
      await db.insert(sensorReadingsTable).values(DEMO_SENSORS);
      console.log(`[seed] ✓ ${DEMO_SENSORS.length} sensor readings`);
    }

    if (await isEmpty(irrigationTable)) {
      await db.insert(irrigationTable).values(DEMO_IRRIGATION);
      console.log(`[seed] ✓ ${DEMO_IRRIGATION.length} irrigation zones`);
    }
  } catch (err) {
    console.error("[seed] Failed:", err);
  }
}
