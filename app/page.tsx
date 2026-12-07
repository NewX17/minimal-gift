"use client";

import { useEffect, useState } from "react";
import liff from "@line/liff";
import { products, Product } from "./products";

// สร้างภาพตัวอย่างกรอบรูปอัตโนมัติ (กรณีร้านยังไม่ได้อัปโหลดรูปจริงใส่โฟลเดอร์ public/products)
const getFallbackFrameImage = (sizeText: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <rect width="400" height="400" fill="#F3EFEA"/>
    <rect x="95" y="70" width="210" height="260" rx="12" fill="#FFFFFF" stroke="#C8A98E" stroke-width="14"/>
    <rect x="120" y="95" width="160" height="210" rx="4" fill="#FAF8F5" stroke="#E5DDD3" stroke-width="2"/>
    <circle cx="165" cy="155" r="18" fill="#E6C9A8"/>
    <path d="M125 275 L175 215 L215 255 L245 225 L275 275 Z" fill="#D5B895"/>
    <text x="200" y="365" font-family="sans-serif" font-size="16" font-weight="bold" fill="#7A6A58" text-anchor="middle">ตัวอย่างกรอบ ${sizeText}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export default function OrderPage() {
  const [isLiffReady, setIsLiffReady] = useState(false);
  const [profile, setProfile] = useState<{ userId: string; displayName: string } | null>(null);

  // State ฟอร์มสั่งซื้อ
  const [selectedProductId, setSelectedProductId] = useState<string>("frame-4x6");
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>("ขาว");
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "shipping">("pickup");
  const [address, setAddress] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const productPrice = selectedProduct ? selectedProduct.price : 0;
  const shippingFee = deliveryMethod === "shipping" ? 50 : 0;
  const totalPrice = productPrice + shippingFee;

  const handleCopyAccount = () => {
    navigator.clipboard.writeText("020376094502");
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !phone) return alert("กรุณาเลือกสินค้าและกรอกเบอร์โทรศัพท์");
    if (deliveryMethod === "shipping" && !address.trim()) return alert("กรุณากรอกที่อยู่จัดส่ง");

    setIsSubmitting(true);

    const baseAddress = deliveryMethod === "pickup" ? "รับเองหน้าร้าน (หลังโรบินสัน บุรีรัมย์)" : address.trim();
    const finalAddress = note.trim() ? `${baseAddress} (หมายเหตุ: ${note.trim()})` : baseAddress;

    const orderPayload = {
      userId: profile?.userId || "Unknown_ID",
      displayName: profile?.displayName || "Guest",
      productName: selectedProduct.name,
      color: selectedColor,
      productPrice: productPrice,
      deliveryMethod: deliveryMethod === "pickup" ? "รับหน้าร้าน" : "ส่งไปรษณีย์",
      shippingFee: shippingFee,
      totalPrice: totalPrice,
      address: finalAddress,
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
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-[#FAF8F5] text-[#5C4D3C]">
        <div className="w-8 h-8 border-4 border-[#C8A98E] border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-medium">กำลังเปิดหน้าร้าน Minimal Gift...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF8F5] pb-10 font-sans text-[#3E352B]">
      {/* แบนเนอร์หัวร้าน */}
      <div className="bg-gradient-to-b from-[#EFE8DF] to-[#FAF8F5] pt-6 pb-4 px-4 border-b border-[#E8DFD5]">
        <div className="max-w-md mx-auto text-center">
          <span className="inline-block px-3 py-1 bg-white/80 text-[#8C6D4F] text-xs font-semibold rounded-full border border-[#E2D5C5] mb-2">
            ของขวัญแฮนด์เมด • อัดรูปฟรีทุกออเดอร์
          </span>
          <h1 className="text-2xl font-bold text-[#2F271E] tracking-tight">Minimal Gift</h1>
          <p className="text-xs text-[#6E5D4B] mt-1">
            กรอบรูปมินิมอลพร้อมอัดภาพ • หน้าร้านหลังโรบินสัน บุรีรัมย์
          </p>

          {/* ขั้นตอนสั่งซื้อย่อ */}
          <div className="grid grid-cols-3 gap-2 mt-4 bg-white/90 p-2.5 rounded-xl border border-[#E8DFD5] text-[11px] text-[#5C4D3C]">
            <div>
              <div className="font-bold text-[#9C7654]">1. เลือกแบบ</div>
              <div>ระบุขนาดและสีกรอบ</div>
            </div>
            <div className="border-x border-[#EFE8DF] px-1">
              <div className="font-bold text-[#9C7654]">2. โอนชำระ</div>
              <div>กดยืนยันรับบิลในแชท</div>
            </div>
            <div>
              <div className="font-bold text-[#9C7654]">3. ส่งรูปภาพ</div>
              <div>ส่งรูป+สลิปในแชทร้าน</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 mt-4">
        {/* แถบชื่อลูกค้า LINE */}
        {profile && (
          <div className="mb-4 px-3.5 py-2.5 bg-white rounded-xl border border-[#E6DCD0] flex items-center justify-between text-xs">
            <span className="text-[#6E5D4B]">ผู้สั่งซื้อ (LINE):</span>
            <span className="font-bold text-[#2F271E]">{profile.displayName}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Section 1: เลือกแบบกรอบรูปพร้อมภาพตัวอย่าง */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#2F271E]">1. เลือกแบบกรอบรูป</h2>
              <span className="text-[11px] text-[#8C6D4F]">แตะรูปเพื่อดูรายละเอียด</span>
            </div>

            <div className="space-y-3">
              {products.map((p) => {
                const isSelected = selectedProductId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProductId(p.id)}
                    className={`relative flex gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? "border-[#9C7654] bg-[#FCF9F5] shadow-sm"
                        : "border-[#EFE8DF] bg-white hover:border-[#D8C7B4]"
                    }`}
                  >
                    {/* รูปตัวอย่างสินค้า */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewProduct(p);
                      }}
                      className="relative w-20 h-20 rounded-lg overflow-hidden bg-[#F3EFEA] flex-shrink-0 border border-[#E8DFD5]"
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.src = getFallbackFrameImage(p.size);
                        }}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-[9px] text-center py-0.5">
                        ขยายดูรายละเอียด
                      </span>
                    </div>

                    {/* ข้อมูลสินค้า */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="font-bold text-sm text-[#2F271E] leading-snug">{p.name}</h3>
                        <input
                          type="radio"
                          name="product"
                          checked={isSelected}
                          onChange={() => setSelectedProductId(p.id)}
                          className="mt-1 accent-[#9C7654] w-4 h-4 flex-shrink-0"
                        />
                      </div>

                      {p.badge && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-[#F4ECE2] text-[#8C6D4F] text-[10px] font-semibold rounded">
                          {p.badge}
                        </span>
                      )}

                      <p className="text-xs text-[#6E5D4B] mt-1 line-clamp-2">{p.description}</p>

                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#9C7654]">{p.price} บาท</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewProduct(p);
                          }}
                          className="text-[11px] underline text-[#7A6A58]"
                        >
                          สิ่งที่จะได้รับ &gt;
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 2: สีขอบกรอบรูป */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5]">
            <h2 className="text-base font-bold text-[#2F271E] mb-3">2. เลือกสีขอบกรอบรูป</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: "ขาว", desc: "คลีน มินิมอล", swatch: "bg-[#FFFFFF] border-gray-300" },
                { name: "น้ำตาล", desc: "ลายไม้ อบอุ่น", swatch: "bg-[#8B5A2B] border-[#6E441E]" },
              ].map((color) => {
                const active = selectedColor === color.name;
                return (
                  <button
                    type="button"
                    key={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition ${
                      active ? "border-[#9C7654] bg-[#FCF9F5]" : "border-[#EFE8DF] bg-white"
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-full border-2 flex-shrink-0 ${color.swatch}`}></span>
                    <div>
                      <div className="text-sm font-bold text-[#2F271E]">สี{color.name}</div>
                      <div className="text-[11px] text-[#7A6A58]">{color.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 3: วิธีรับสินค้า */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5]">
            <h2 className="text-base font-bold text-[#2F271E] mb-3">3. วิธีรับสินค้า</h2>
            <div className="space-y-2.5">
              <label
                className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${
                  deliveryMethod === "pickup" ? "border-[#9C7654] bg-[#FCF9F5]" : "border-[#EFE8DF]"
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  checked={deliveryMethod === "pickup"}
                  onChange={() => setDeliveryMethod("pickup")}
                  className="mt-1 accent-[#9C7654]"
                />
                <div className="text-sm">
                  <div className="font-bold text-[#2F271E]">รับเองหน้าร้าน (ฟรี)</div>
                  <div className="text-xs text-[#6E5D4B]">พิกัด: หลังโรบินสัน บุรีรัมย์ (นัดรับในแชทได้เลย)</div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${
                  deliveryMethod === "shipping" ? "border-[#9C7654] bg-[#FCF9F5]" : "border-[#EFE8DF]"
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  checked={deliveryMethod === "shipping"}
                  onChange={() => setDeliveryMethod("shipping")}
                  className="mt-1 accent-[#9C7654]"
                />
                <div className="text-sm">
                  <div className="font-bold text-[#2F271E]">จัดส่งไปรษณีย์ / พัสดุ (+50 บาท)</div>
                  <div className="text-xs text-[#6E5D4B]">แพ็คห่อกันกระแทกอย่างดี จัดส่งทั่วประเทศ</div>
                </div>
              </label>
            </div>

            {deliveryMethod === "shipping" && (
              <div className="mt-3">
                <label className="block text-xs font-semibold text-[#5C4D3C] mb-1">
                  ชื่อ-นามสกุล และที่อยู่จัดส่ง *
                </label>
                <textarea
                  placeholder="ระบุชื่อผู้รับ บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-3 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
                  rows={3}
                  required
                />
              </div>
            )}
          </section>

          {/* Section 4: ข้อมูลติดต่อและหมายเหตุ */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5] space-y-3">
            <h2 className="text-base font-bold text-[#2F271E]">4. ข้อมูลติดต่อ</h2>
            <div>
              <label className="block text-xs font-semibold text-[#5C4D3C] mb-1">เบอร์โทรศัพท์ *</label>
              <input
                type="tel"
                placeholder="08X-XXX-XXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-3 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4D3C] mb-1">
                ข้อความในการ์ด / หมายเหตุเพิ่มเติม (ถ้ามี)
              </label>
              <input
                type="text"
                placeholder="เช่น Happy Birthday, ใช้ด่วนวันที่..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full p-3 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
              />
            </div>
          </section>

          {/* Section 5: สรุปยอดและช่องทางชำระเงิน */}
          {selectedProduct && (
            <section className="bg-white p-4 rounded-2xl shadow-sm border-2 border-[#E2D5C5]">
              <h3 className="font-bold text-base text-[#2F271E] mb-3 border-b border-[#EFE8DF] pb-2">
                สรุปรายการสั่งซื้อ
              </h3>
              <div className="space-y-1.5 text-sm mb-3">
                <div className="flex justify-between">
                  <span className="text-[#6E5D4B]">
                    {selectedProduct.name} (สี{selectedColor})
                  </span>
                  <span className="font-medium">{productPrice} บาท</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E5D4B]">ค่าจัดส่ง</span>
                  <span className="font-medium">{shippingFee === 0 ? "ฟรี" : `${shippingFee} บาท`}</span>
                </div>
                <div className="flex justify-between font-bold text-lg text-[#9C7654] pt-2 border-t border-[#EFE8DF]">
                  <span>ยอดชำระสุทธิ</span>
                  <span>{totalPrice} บาท</span>
                </div>
              </div>

              {/* กล่องบัญชีธนาคาร + ปุ่มคัดลอก */}
              <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E2D5C5] text-center">
                <p className="text-xs text-[#6E5D4B] mb-1">โอนชำระเงินเข้าบัญชี</p>
                <p className="font-bold text-base text-pink-600">ธนาคารออมสิน (GSB)</p>
                <div className="flex items-center justify-center gap-2 my-1">
                  <span className="font-bold text-xl tracking-wider text-[#2F271E]">020376094502</span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="px-2.5 py-1 bg-[#9C7654] text-white text-xs font-semibold rounded-lg active:scale-95 transition"
                  >
                    {copiedAccount ? "คัดลอกแล้ว ✓" : "คัดลอก"}
                  </button>
                </div>
                <p className="text-xs text-[#5C4D3C]">ชื่อบัญชี: ศักดา สิงหฤทธิ์</p>
              </div>
            </section>
          )}

          {/* ปุ่มยืนยันออเดอร์ */}
          <button
            type="submit"
            disabled={isSubmitting || !selectedProductId}
            className={`w-full py-3.5 rounded-xl font-bold text-white text-base transition ${
              isSubmitting || !selectedProductId
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-[#9C7654] hover:bg-[#856243] shadow-md active:scale-[0.99]"
            }`}
          >
            {isSubmitting ? "กำลังบันทึกออเดอร์..." : "ยืนยันออเดอร์ (ไปหน้าแชทเพื่อส่งสลิปและรูป)"}
          </button>
        </form>
      </div>

      {/* Modal แสดงรายละเอียดสินค้าและสิ่งที่จะได้รับ */}
      {previewProduct && (
        <div
          onClick={() => setPreviewProduct(null)}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-xl"
          >
            <div className="relative h-64 bg-[#F3EFEA]">
              <img
                src={previewProduct.image}
                alt={previewProduct.name}
                onError={(e) => {
                  e.currentTarget.src = getFallbackFrameImage(previewProduct.size);
                }}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                className="absolute top-3 right-3 w-8 h-8 bg-black/60 text-white rounded-full flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-5">
              <div className="flex justify-between items-start gap-2">
                <h3 className="font-bold text-lg text-[#2F271E]">{previewProduct.name}</h3>
                <span className="font-bold text-lg text-[#9C7654] whitespace-nowrap">
                  {previewProduct.price} ฿
                </span>
              </div>
              <p className="text-xs text-[#6E5D4B] mt-1">{previewProduct.description}</p>

              <div className="mt-4 bg-[#FAF8F5] p-3 rounded-xl border border-[#EFE8DF]">
                <div className="text-xs font-bold text-[#2F271E] mb-1.5">สิ่งที่จะได้รับในชุด:</div>
                <ul className="space-y-1 text-xs text-[#5C4D3C]">
                  {previewProduct.includes.map((item, idx) => (
                    <li key={idx}>✓ {item}</li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedProductId(previewProduct.id);
                  setPreviewProduct(null);
                }}
                className="w-full mt-4 py-2.5 bg-[#9C7654] text-white font-bold text-sm rounded-xl"
              >
                เลือกกรอบรุ่นนี้
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}