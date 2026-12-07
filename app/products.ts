export interface Product {
  id: string;
  name: string;
  price: number;
  colors: string[];
}

export const products: Product[] = [
  {
    id: "frame-3x4",
    name: "กรอบรูป 3x4 นิ้ว (เดี่ยว)",
    price: 69,
    colors: ["ขาว", "น้ำตาล"],
  },
  {
    id: "frame-2x6",
    name: "กรอบรูปฟิล์ม 2x6 นิ้ว",
    price: 79,
    colors: ["ขาว", "น้ำตาล"],
  },
  {
    id: "frame-4x6",
    name: "กรอบรูป 4x6 นิ้ว",
    price: 99,
    colors: ["ขาว", "น้ำตาล"],
  },
  {
    id: "frame-double-3x4",
    name: "กรอบรูปบานพับคู่ (ขนาด 3x4 นิ้ว)",
    price: 149,
    colors: ["ขาว", "น้ำตาล"],
  },
];