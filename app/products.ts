export type ProductCategory = "single" | "hinge" | "print";

export interface Product {
  id: string;
  category: ProductCategory;
  name: string;
  size: string;
  slots: number;
  price: number;
  minQty?: number;
  badge?: string;
  description: string;
  aspectRatio: [number, number];
  widthCm: number;
  heightCm: number;
}

export const products: Product[] = [
  // 1. กรอบปกติ
  {
    id: "single-2x3",
    category: "single",
    name: "กรอบปกติ 2x3 นิ้ว",
    size: "2x3 นิ้ว",
    slots: 1,
    price: 59,
    badge: "มินิน่ารัก",
    description: "กรอบไม้มินิมอลขนาดพกพา ตั้งโต๊ะทำงานหรือชั้นวางของได้พอดี",
    aspectRatio: [2, 3],
    widthCm: 5.08,
    heightCm: 7.62,
  },
  {
    id: "single-3x4",
    category: "single",
    name: "กรอบปกติ 3x4 นิ้ว",
    size: "3x4 นิ้ว",
    slots: 1,
    price: 69,
    badge: "เริ่มต้นยอดนิยม",
    description: "ขนาดกำลังดี ใส่ได้ทั้งรูปเดี่ยว รูปคู่ หรือแต่งลาย A / B",
    aspectRatio: [3, 4],
    widthCm: 7.62,
    heightCm: 10.16,
  },
  {
    id: "single-2x6",
    category: "single",
    name: "กรอบปกติ 2x6 นิ้ว (Photobooth)",
    size: "2x6 นิ้ว",
    slots: 1,
    price: 79,
    badge: "ยอดฮิต ✨",
    description: "กรอบทรงยาวสไตล์ตู้ถ่ายรูป เหมาะกับลายหมวด C (C0–C11)",
    aspectRatio: [2, 6],
    widthCm: 5.08,
    heightCm: 15.24,
  },
  {
    id: "single-4x6",
    category: "single",
    name: "กรอบปกติ 4x6 นิ้ว",
    size: "4x6 นิ้ว",
    slots: 1,
    price: 99,
    badge: "ขายดี 🔥",
    description: "ขนาดมาตรฐานเห็นรายละเอียดภาพและข้อความชัดเจน ตั้งได้ทั้งแนวตั้ง/แนวนอน",
    aspectRatio: [4, 6],
    widthCm: 10.16,
    heightCm: 15.24,
  },

  // 2. กรอบบานพับ
  {
    id: "hinge-2x2",
    category: "hinge",
    name: "กรอบบานพับ 2x2 นิ้ว (คู่)",
    size: "2x2 นิ้ว (2 ช่อง)",
    slots: 2,
    price: 99,
    badge: "ทรงจัตุรัสน่ารัก",
    description: "กรอบบานพับทรงสี่เหลี่ยมจัตุรัส เปิดตั้งโชว์ได้ 2 ด้าน",
    aspectRatio: [2, 2],
    widthCm: 5.08,
    heightCm: 5.08,
  },
  {
    id: "hinge-2x3",
    category: "hinge",
    name: "กรอบบานพับ 2x3 นิ้ว (คู่)",
    size: "2x3 นิ้ว (2 ช่อง)",
    slots: 2,
    price: 129,
    description: "กรอบบานพับขนาดกะทัดรัด ใส่รูปคู่หรือรูปคู่การ์ดอวยพร",
    aspectRatio: [2, 3],
    widthCm: 5.08,
    heightCm: 7.62,
  },
  {
    id: "hinge-3x4",
    category: "hinge",
    name: "กรอบบานพับ 3x4 นิ้ว (คู่)",
    size: "3x4 นิ้ว (2 ช่อง)",
    slots: 2,
    price: 149,
    badge: "ของขวัญแนะนำ 🎁",
    description: "บานพับคู่ยอดนิยม เลือกจับคู่ลายได้ 2 ด้าน เช่น A1 + A6 หรือ B3 + B2",
    aspectRatio: [3, 4],
    widthCm: 7.62,
    heightCm: 10.16,
  },
  {
    id: "hinge-4x6",
    category: "hinge",
    name: "กรอบบานพับ 4x6 นิ้ว (คู่)",
    size: "4x6 นิ้ว (2 ช่อง)",
    slots: 2,
    price: 189,
    badge: "พรีเมียมเต็มตา",
    description: "บานพับขนาดใหญ่ ใส่รูปและข้อความอวยพรได้เต็มพื้นที่",
    aspectRatio: [4, 6],
    widthCm: 10.16,
    heightCm: 15.24,
  },
  {
    id: "hinge-2x3-3fold",
    category: "hinge",
    name: "กรอบบานพับ 2x3 นิ้ว (3 พับ ตัว N)",
    size: "2x3 นิ้ว (3 ช่อง)",
    slots: 3,
    price: 219,
    badge: "3 ช่องจุใจ",
    description: "กรอบพับ 3 ตอนรูปตัว N ใส่ภาพได้ต่อเนื่องถึง 3 ช่อง",
    aspectRatio: [2, 3],
    widthCm: 5.08,
    heightCm: 7.62,
  },

  // 3. อัดรูปแบบแผ่น (ไม่เอากรอบ)
  {
    id: "print-2x3",
    category: "print",
    name: "อัดรูปแผ่น 2x3 Polaroid",
    size: "2x3 นิ้ว (ขั้นต่ำ 20 รูป)",
    slots: 1,
    price: 5,
    minQty: 20,
    badge: "ขั้นต่ำ 20 รูป",
    description: "อัดรูปโพลารอยด์ขนาด 2x3 นิ้ว คมชัด สีสวย (สั่งขั้นต่ำ 20 ใบขึ้นไป)",
    aspectRatio: [2, 3],
    widthCm: 5.08,
    heightCm: 7.62,
  },
  {
    id: "print-2x6",
    category: "print",
    name: "อัดรูปแผ่น 2x6 Photobooth",
    size: "2x6 นิ้ว",
    slots: 1,
    price: 29,
    description: "อัดรูปสติปโฟโต้บูธ 2x6 นิ้ว เลือกลายหมวด C0–C11 ได้",
    aspectRatio: [2, 6],
    widthCm: 5.08,
    heightCm: 15.24,
  },
  {
    id: "print-3x4",
    category: "print",
    name: "อัดรูปแผ่น 3x4 นิ้ว",
    size: "3x4 นิ้ว",
    slots: 1,
    price: 19,
    description: "อัดรูปขนาด 3x4 นิ้ว เลือกเต็มกรอบหรือใส่ลาย A / B ได้",
    aspectRatio: [3, 4],
    widthCm: 7.62,
    heightCm: 10.16,
  },
  {
    id: "print-4x6",
    category: "print",
    name: "อัดรูปแผ่น 4x6 นิ้ว",
    size: "4x6 นิ้ว",
    slots: 1,
    price: 39,
    description: "อัดรูปมาตรฐานขนาด 4x6 นิ้ว เลือกเต็มกรอบหรือใส่ลาย A / B ได้",
    aspectRatio: [4, 6],
    widthCm: 10.16,
    heightCm: 15.24,
  },
];

export const PATTERN_A = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8"];
export const PATTERN_B = ["B0", "B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9"];
export const PATTERN_B_NO_HINGE = ["B7", "B8", "B9"];
export const PATTERN_C = ["C0", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "C10", "C11"];

export const STUDIO_BG_COLORS = [
  { name: "ตามแบบร้าน", hex: "#FAF8F5" },
  { name: "ขาวคลีน", hex: "#FFFFFF" },
  { name: "ครีมพาสเทล", hex: "#F7EFE2" },
  { name: "ชมพูพาสเทล", hex: "#FCE4EC" },
  { name: "ฟ้าพาสเทล", hex: "#E3F2FD" },
  { name: "เขียวมัทฉะ", hex: "#E8F5E9" },
  { name: "น้ำตาลโกโก้", hex: "#5D4037" },
  { name: "ดำมินิมอล", hex: "#222222" },
];