"use client";

import { useEffect, useState } from "react";
import liff from "@line/liff";
import { products } from "./products";

export default function OrderPage() {
  // 1. State สำหรับเก็บข้อมูล LINE LIFF
  const [isLiffReady, setIsLiffReady] = useState(false);
  const [profile, setProfile] = useState<{ userId: string; displayName: string } | null>(null);

  // 2. State สำหรับฟอร์มสั่งซื้อ
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("ขาว");
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "shipping">("pickup");
  const [address, setAddress] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 3. Initialize LINE LIFF
  useEffect(() => {
    const initLiff = async () => {
      try {
        await liff.init({ liffId: process.env.NEXT_PUBLIC_LIFF_ID as string });
        if (liff.isLoggedIn()) {
          const userProfile = await liff.getProfile();
          setProfile({
            userId: userProfile.userId,
            displayName: userProfile.displayName,
          });
        } else {
          liff.login();
        }
        setIsLiffReady(true);
      } catch (error) {
        console.error("LIFF Initialization failed", error);
      }
    };
    initLiff();
  }, []);

  // 4. ลอจิกการคำนวณราคา
  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const productPrice = selectedProduct ? selectedProduct.price : 0;
  const shippingFee = deliveryMethod === "shipping" ? 50 : 0;
  const totalPrice = productPrice + shippingFee;

  // 5. ฟังก์ชันส่งข้อมูลออเดอร์ไปที่ GAS
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !phone) return alert("กรุณาเลือกสินค้าและกรอกเบอร์โทรศัพท์");
    if (deliveryMethod === "shipping" && !address.trim()) return alert("กรุณากรอกที่อยู่จัดส่ง");

    setIsSubmitting(true);

    const orderPayload = {
      userId: profile?.userId || "Unknown_ID",
      displayName: profile?.displayName || "Guest",
      productName: selectedProduct.name,
      color: selectedColor,
      productPrice: productPrice,
      deliveryMethod: deliveryMethod === "pickup" ? "รับหน้าร้าน" : "ส่งไปรษณีย์",
      shippingFee: shippingFee,
      totalPrice: totalPrice,
      address: deliveryMethod === "pickup" ? "รับเองหน้าร้าน (โรบินสัน บุรีรัมย์)" : address,
      phone: phone,
      timestamp: new Date().toISOString(),
    };

    try {
      await fetch(process.env.NEXT_PUBLIC_GAS_URL as string, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(orderPayload),
      });

      alert("บันทึกออเดอร์สำเร็จ! ระบบจะพาท่านไปยังแชทเพื่อส่งสลิปและรูปภาพ");
      window.location.href = process.env.NEXT_PUBLIC_LINE_OA_URL as string;
    } catch (error) {
      console.error(error);
      alert("เกิดข้อผิดพลาดในการสั่งซื้อ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLiffReady) {
    return <div className="flex justify-center items-center h-screen">กำลังโหลดข้อมูล LINE...</div>;
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 font-sans text-gray-800">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border p-6">
        <h1 className="text-2xl font-bold text-center mb-6 text-gray-900">Minimal Gift (minimalgift.a)</h1>

        {/* ข้อมูลลูกค้าจาก LINE */}
        {profile && (
          <div className="mb-6 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
            สั่งซื้อในชื่อ: <strong>{profile.displayName}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: เลือกสินค้า */}
          <div>
            <label className="block text-sm font-semibold mb-2">1. เลือกแบบกรอบรูป</label>
            <div className="space-y-2">
              {products.map((p) => (
                <label key={p.id} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition">
                  <input
                    type="radio"
                    name="product"
                    value={p.id}
                    checked={selectedProductId === p.id}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="mr-3 w-4 h-4 text-blue-600"
                  />
                  <div className="flex-1">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-sm text-gray-500">{p.price} บาท</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Section 2: เลือกสี */}
          {selectedProductId && (
            <div>
              <label className="block text-sm font-semibold mb-2">2. สีขอบกรอบรูป</label>
              <div className="flex space-x-4">
                {["ขาว", "น้ำตาล"].map((color) => (
                  <label key={color} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="color"
                      value={color}
                      checked={selectedColor === color}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="w-4 h-4"
                    />
                    <span>{color}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Section 3: วิธีรับสินค้า */}
          <div>
            <label className="block text-sm font-semibold mb-2">3. วิธีรับสินค้า</label>
            <div className="flex flex-col space-y-2 mb-3">
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="delivery"
                  value="pickup"
                  checked={deliveryMethod === "pickup"}
                  onChange={() => setDeliveryMethod("pickup")}
                  className="w-4 h-4"
                />
                <span>รับเองหน้าร้าน (หลังโรบินสัน บุรีรัมย์) - ฟรี</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="delivery"
                  value="shipping"
                  checked={deliveryMethod === "shipping"}
                  onChange={() => setDeliveryMethod("shipping")}
                  className="w-4 h-4"
                />
                <span>ส่งไปรษณีย์ (+50 บาท)</span>
              </label>
            </div>

            {/* ช่องกรอกที่อยู่ (แสดงเมื่อเลือกจัดส่ง) */}
            {deliveryMethod === "shipping" && (
              <textarea
                placeholder="กรอกชื่อ-นามสกุล และที่อยู่จัดส่งโดยละเอียด..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full p-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
                required
              />
            )}
          </div>

          {/* Section 4: ข้อมูลติดต่อ */}
          <div>
            <label className="block text-sm font-semibold mb-2">4. เบอร์โทรติดต่อ</label>
            <input
              type="tel"
              placeholder="08X-XXX-XXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Section 5: สรุปยอดและช่องทางชำระเงิน */}
          {selectedProductId && (
            <div className="bg-gray-100 p-4 rounded-xl">
              <h3 className="font-semibold text-lg mb-3 border-b pb-2">สรุปยอดชำระ</h3>
              <div className="flex justify-between text-sm mb-1">
                <span>ค่าสินค้า</span>
                <span>{productPrice} บาท</span>
              </div>
              <div className="flex justify-between text-sm mb-3">
                <span>ค่าจัดส่ง</span>
                <span>{shippingFee} บาท</span>
              </div>
              <div className="flex justify-between font-bold text-lg text-blue-700 mb-4">
                <span>ยอดสุทธิ</span>
                <span>{totalPrice} บาท</span>
              </div>

              <div className="bg-white p-3 rounded border text-sm text-center">
                <p className="text-gray-500 mb-1">กรุณาโอนเงินเข้าบัญชี</p>
                <p className="font-bold text-base text-pink-600">ธนาคารออมสิน (GSB)</p>
                <p className="font-bold text-lg tracking-wider my-0.5">020376094502</p>
                <p className="text-gray-600">ชื่อบัญชี: ศักดา สิงหฤทธิ์</p>
              </div>
            </div>
          )}

          {/* ปุ่ม Submit */}
          <button
            type="submit"
            disabled={isSubmitting || !selectedProductId}
            className={`w-full py-3 rounded-lg font-bold text-white transition ${
              isSubmitting || !selectedProductId
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 shadow-md"
            }`}
          >
            {isSubmitting ? "กำลังดำเนินการ..." : "ยืนยันออเดอร์ (เพื่อส่งสลิปและรูปในแชท)"}
          </button>
        </form>
      </div>
    </main>
  );
}