"use client";

import { useEffect, useRef, useState } from "react";
import liff from "@line/liff";
import {
  products,
  ProductCategory,
  PATTERN_A,
  PATTERN_B,
  PATTERN_B_NO_HINGE,
  PATTERN_C,
  STUDIO_BG_COLORS,
} from "./products";

type PatternGroup = "FULL" | "A" | "B" | "C";

export default function OrderPage() {
  const [isLiffReady, setIsLiffReady] = useState(false);
  const [profile, setProfile] = useState<{ userId: string; displayName: string } | null>(null);

  // 1. หมวดสินค้าและจำนวน
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("single");
  const [selectedProductId, setSelectedProductId] = useState<string>("single-4x6");
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedColor, setSelectedColor] = useState<string>("ขาว");

  // 2. แบบลาย A / B / C
  const [patternGroup, setPatternGroup] = useState<PatternGroup>("A");
  const [selectedPattern1, setSelectedPattern1] = useState<string>("A1");
  const [selectedPattern2, setSelectedPattern2] = useState<string>("A6");
  const [selectedPattern3, setSelectedPattern3] = useState<string>("A2");
  const [customText, setCustomText] = useState<string>("");
  const [bgColorNote, setBgColorNote] = useState<string>("ตามแบบร้าน");

  // 3. ห้องแต่งรูป Mini Frame Studio (HTML5 Canvas)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [imgScale, setImgScale] = useState<number>(1);
  const [imgPos, setImgPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [textPos, setTextPos] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.85 });
  const [textColor, setTextColor] = useState<string>("#3E352B");
  const [studioBgHex, setStudioBgHex] = useState<string>("#FAF8F5");
  const [isDragging, setIsDragging] = useState<"image" | "text" | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [previewRealFrame, setPreviewRealFrame] = useState<boolean>(false);
  const [hasDownloadedDesign, setHasDownloadedDesign] = useState<boolean>(false);

  // 4. การจัดส่งและการยืนยันกติกา
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "shipping">("pickup");
  const [isRemoteArea, setIsRemoteArea] = useState<boolean>(false);
  const [address, setAddress] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [agreeNoEditRule, setAgreeNoEditRule] = useState<boolean>(false);
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    const timeoutId = setTimeout(() => {
      if (mounted) setIsLiffReady(true);
    }, 3500);

    const initLiff = async () => {
      const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
      if (!liffId) {
        if (mounted) setIsLiffReady(true);
        return;
      }
      try {
        await liff.init({ liffId });
        if (liff.isLoggedIn()) {
          const userProfile = await liff.getProfile();
          if (mounted) {
            setProfile({
              userId: userProfile.userId,
              displayName: userProfile.displayName,
            });
          }
        }
      } catch (error) {
        console.error("LIFF Initialization failed", error);
      } finally {
        clearTimeout(timeoutId);
        if (mounted) setIsLiffReady(true);
      }
    };

    initLiff();
    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  const selectedProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const is2x6Product = selectedProduct.id.includes("2x6");
  const isHingeProduct = selectedProduct.category === "hinge";

  // สลับหมวดสินค้าแล้วอัปเดตตัวเลือกเริ่มต้นให้สอดคล้อง
  const handleSelectCategory = (cat: ProductCategory) => {
    setActiveCategory(cat);
    const firstInCat = products.find((p) => p.category === cat);
    if (firstInCat) {
      handleSelectProduct(firstInCat.id);
    }
  };

  const handleSelectProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;

    setQuantity(prod.minQty || 1);

    if (prod.id.includes("2x6")) {
      setPatternGroup("C");
      setSelectedPattern1("C1");
    } else if (patternGroup === "C") {
      setPatternGroup("A");
      setSelectedPattern1("A1");
    }

    if (prod.category === "hinge" && PATTERN_B_NO_HINGE.includes(selectedPattern1)) {
      setSelectedPattern1("B1");
    }
  };

  // รายการรหัสลายที่ใช้ได้ตามเงื่อนไข
  const getAvailableCodes = () => {
    if (patternGroup === "A") return PATTERN_A;
    if (patternGroup === "B") {
      return isHingeProduct
        ? PATTERN_B.filter((c) => !PATTERN_B_NO_HINGE.includes(c))
        : PATTERN_B;
    }
    if (patternGroup === "C") return PATTERN_C;
    return [];
  };

  // อัปโหลดรูปเข้า Studio
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setUploadedImg(img);
        setImgScale(1);
        setImgPos({ x: 0, y: 0 });
        setHasDownloadedDesign(false);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // วาดภาพบน HTML5 Canvas พร้อมเส้นประ Safe Zone 0.5 ซม.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const [arW, arH] = selectedProduct.aspectRatio;
    const baseHeight = 420;
    const baseWidth = Math.round((baseHeight * arW) / arH);
    canvas.width = baseWidth;
    canvas.height = baseHeight;

    // 1. พื้นหลัง
    ctx.fillStyle = studioBgHex;
    ctx.fillRect(0, 0, baseWidth, baseHeight);

    // คำนวณ Safe Zone 0.5 ซม. จากขนาดจริง
    const safeMarginX = Math.round((0.5 / selectedProduct.widthCm) * baseWidth);
    const safeMarginY = Math.round((0.5 / selectedProduct.heightCm) * baseHeight);

    // 2. วาดรูปถ่ายลูกค้า (ถ้ามี)
    if (uploadedImg) {
      ctx.save();
      // ถ้าเลือกโหมดใส่แบบ (ไม่ใช่ FULL) ให้เว้นขอบกรอบรูปด้านในสวยๆ
      if (patternGroup !== "FULL") {
        const padX = safeMarginX + 12;
        const padY = safeMarginY + 14;
        const boxH = patternGroup === "B" ? baseHeight - padY * 2 - 42 : baseHeight - padY * 2;
        ctx.beginPath();
        ctx.roundRect(padX, padY, baseWidth - padX * 2, boxH, 10);
        ctx.clip();
      }

      const scaleBase = Math.max(baseWidth / uploadedImg.width, baseHeight / uploadedImg.height);
      const drawW = uploadedImg.width * scaleBase * imgScale;
      const drawH = uploadedImg.height * scaleBase * imgScale;
      const drawX = (baseWidth - drawW) / 2 + imgPos.x;
      const drawY = (baseHeight - drawH) / 2 + imgPos.y;
      ctx.drawImage(uploadedImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    } else {
      // กรอบจำลองตอนยังไม่อัปโหลดรูป
      ctx.strokeStyle = "#D4C4B2";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(
        safeMarginX + 12,
        safeMarginY + 12,
        baseWidth - (safeMarginX + 12) * 2,
        baseHeight - (safeMarginY + 12) * 2
      );
      ctx.setLineDash([]);
      ctx.fillStyle = "#8C7A68";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("พื้นที่วางรูปของคุณ", baseWidth / 2, baseHeight / 2 - 6);
      ctx.font = "11px sans-serif";
      ctx.fillText(`แบบ: ${patternGroup === "FULL" ? "เต็มกรอบ" : selectedPattern1}`, baseWidth / 2, baseHeight / 2 + 14);
    }

    // 3. วาดข้อความ (เฉพาะหมวด B และ C) และล็อกให้อยู่ใน Safe Zone 0.5 ซม.
    if ((patternGroup === "B" || patternGroup === "C") && customText.trim()) {
      ctx.font = "bold 18px sans-serif";
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const clampedX = Math.min(
        Math.max(textPos.x * baseWidth, safeMarginX + 35),
        baseWidth - safeMarginX - 35
      );
      const clampedY = Math.min(
        Math.max(textPos.y * baseHeight, safeMarginY + 16),
        baseHeight - safeMarginY - 16
      );
      ctx.fillText(customText.trim(), clampedX, clampedY);
    }

    // 4. เส้นประ Safe Zone 0.5 ซม. หรือ จำลองขอบกรอบไม้จริง
    if (previewRealFrame) {
      const frameColor =
        selectedColor === "ดำ" ? "#1E1E1E" : selectedColor === "น้ำตาล" ? "#7B4B2A" : "#FFFFFF";
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(safeMarginX, safeMarginY) * 2;
      ctx.strokeRect(0, 0, baseWidth, baseHeight);
    } else {
      ctx.save();
      ctx.strokeStyle = "rgba(220, 38, 38, 0.75)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(
        safeMarginX,
        safeMarginY,
        baseWidth - safeMarginX * 2,
        baseHeight - safeMarginY * 2
      );
      ctx.restore();
    }
  }, [
    selectedProduct,
    studioBgHex,
    uploadedImg,
    imgScale,
    imgPos,
    patternGroup,
    selectedPattern1,
    customText,
    textPos,
    textColor,
    previewRealFrame,
    selectedColor,
  ]);

  // ลากรูปหรือข้อความด้วยนิ้ว/เมาส์
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    if (
      (patternGroup === "B" || patternGroup === "C") &&
      customText.trim() &&
      Math.abs(relX - textPos.x) < 0.25 &&
      Math.abs(relY - textPos.y) < 0.12
    ) {
      setIsDragging("text");
    } else if (uploadedImg) {
      setIsDragging("image");
      setDragStart({ x: e.clientX - imgPos.x, y: e.clientY - imgPos.y });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();

    if (isDragging === "text") {
      const nextX = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0.15), 0.85);
      const nextY = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0.1), 0.9);
      setTextPos({ x: nextX, y: nextY });
    } else if (isDragging === "image") {
      setImgPos({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handlePointerUp = () => setIsDragging(null);

  // ดาวน์โหลดภาพตัวอย่างที่แต่งเสร็จแล้ว (ตัดเส้นประออกก่อนเซฟ)
  const handleDownloadStudioImage = () => {
    const confirmSave = window.confirm(
      "⚠️ แจ้งเตือนสำคัญ:\nเมื่อกดบันทึกและส่งรูปให้ทางร้านแล้ว จะไม่สามารถแก้ไขรูปได้ทุกกรณี\nหากต้องการแก้ไขภาพภายหลัง มีค่าบริการแก้ไข 20 บาท\n\nกด 'ตกลง' เพื่อบันทึกรูปลงเครื่อง"
    );
    if (!confirmSave) return;

    setPreviewRealFrame(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    // วาดเวอร์ชันสะอาด (ไม่มีเส้นประสีแดง) ลงชั่วคราวเพื่อดาวน์โหลด
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tCtx = tempCanvas.getContext("2d");
    if (!tCtx) return;

    tCtx.fillStyle = studioBgHex;
    tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    const safeMarginX = Math.round((0.5 / selectedProduct.widthCm) * tempCanvas.width);
    const safeMarginY = Math.round((0.5 / selectedProduct.heightCm) * tempCanvas.height);

    if (uploadedImg) {
      tCtx.save();
      if (patternGroup !== "FULL") {
        const padX = safeMarginX + 12;
        const padY = safeMarginY + 14;
        const boxH = patternGroup === "B" ? tempCanvas.height - padY * 2 - 42 : tempCanvas.height - padY * 2;
        tCtx.beginPath();
        tCtx.roundRect(padX, padY, tempCanvas.width - padX * 2, boxH, 10);
        tCtx.clip();
      }
      const scaleBase = Math.max(tempCanvas.width / uploadedImg.width, tempCanvas.height / uploadedImg.height);
      const drawW = uploadedImg.width * scaleBase * imgScale;
      const drawH = uploadedImg.height * scaleBase * imgScale;
      tCtx.drawImage(
        uploadedImg,
        (tempCanvas.width - drawW) / 2 + imgPos.x,
        (tempCanvas.height - drawH) / 2 + imgPos.y,
        drawW,
        drawH
      );
      tCtx.restore();
    }

    if ((patternGroup === "B" || patternGroup === "C") && customText.trim()) {
      tCtx.font = "bold 18px sans-serif";
      tCtx.fillStyle = textColor;
      tCtx.textAlign = "center";
      tCtx.textBaseline = "middle";
      const clampedX = Math.min(
        Math.max(textPos.x * tempCanvas.width, safeMarginX + 35),
        tempCanvas.width - safeMarginX - 35
      );
      const clampedY = Math.min(
        Math.max(textPos.y * tempCanvas.height, safeMarginY + 16),
        tempCanvas.height - safeMarginY - 16
      );
      tCtx.fillText(customText.trim(), clampedX, clampedY);
    }

    const link = document.createElement("a");
    link.download = `minimalgift-${selectedProduct.id}.jpg`;
    link.href = tempCanvas.toDataURL("image/jpeg", 0.92);
    link.click();
    setHasDownloadedDesign(true);
  };

  // คำนวณราคาสุทธิ
  const unitPrice = selectedProduct.price;
  const subTotal = unitPrice * quantity;
  const shippingFee = deliveryMethod === "pickup" ? 0 : 50 + (isRemoteArea ? 50 : 0);
  const totalPrice = subTotal + shippingFee;

  // สรุปรหัสลายที่เลือก
  const getPatternSummary = () => {
    if (patternGroup === "FULL") return "เต็มกรอบ (ไม่ใส่แบบ)";
    if (selectedProduct.slots === 2) return `${selectedPattern1} + ${selectedPattern2}`;
    if (selectedProduct.slots === 3) return `${selectedPattern1} + ${selectedPattern2} + ${selectedPattern3}`;
    return selectedPattern1;
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText("020376094502");
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return alert("กรุณากรอกเบอร์โทรศัพท์ติดต่อ");
    if (selectedProduct.minQty && quantity < selectedProduct.minQty) {
      return alert(`${selectedProduct.name} ต้องสั่งขั้นต่ำ ${selectedProduct.minQty} รูปขึ้นไปครับ`);
    }
    if (deliveryMethod === "shipping" && !address.trim()) {
      return alert("กรุณากรอกชื่อและที่อยู่จัดส่ง");
    }
    if (!agreeNoEditRule) {
      return alert("กรุณากดติ๊กยอมรับเงื่อนไขการส่งรูป (ส่งแล้วแก้ไม่ได้ / แก้ไขเสีย 20 บาท)");
    }

    setIsSubmitting(true);

    const detailTags = [
      `จำนวน: ${quantity} ${selectedProduct.category === "print" ? "ใบ" : "ชิ้น"}`,
      `ลาย: ${getPatternSummary()}`,
      `พื้นหลัง: ${bgColorNote}`,
      customText.trim() ? `ข้อความ: "${customText.trim()}"` : "",
      note.trim() ? `หมายเหตุ: ${note.trim()}` : "",
      `กติการูป: รับทราบ(แก้+20บ.)`,
    ]
      .filter(Boolean)
      .join(" | ");

    const baseAddress =
      deliveryMethod === "pickup"
        ? "รับเองหน้าร้าน (หลังโรบินสัน บุรีรัมย์)"
        : `${address.trim()}${isRemoteArea ? " [พื้นที่ห่างไกล +50]" : ""}`;

    const orderPayload = {
      userId: profile?.userId || "Unknown_ID",
      displayName: profile?.displayName || "Guest",
      productName: `${selectedProduct.name} x${quantity}`,
      color: selectedProduct.category === "print" ? "อัดแผ่น (ไม่มีกรอบ)" : selectedColor,
      productPrice: subTotal,
      deliveryMethod:
        deliveryMethod === "pickup"
          ? "รับหน้าร้าน"
          : isRemoteArea
          ? "ส่งพัสดุ (พื้นที่ห่างไกล)"
          : "ส่งพัสดุปกติ",
      shippingFee: shippingFee,
      totalPrice: totalPrice,
      address: `${baseAddress} || ${detailTags}`,
      phone: phone.trim(),
      timestamp: new Date().toISOString(),
    };

    try {
      await fetch(process.env.NEXT_PUBLIC_GAS_URL as string, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(orderPayload),
      });

      alert(
        "บันทึกออเดอร์สำเร็จ! ระบบจะพาไปหน้าแชทเพื่อส่งสลิปและรูปภาพ\n(หมายเหตุ: ส่งรูปแล้วงดแก้ไขทุกกรณี หากแก้ไขเสีย 20 บาท)"
      );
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
        <p className="text-sm font-medium">กำลังเปิดหน้าร้าน Minimalgift.a...</p>
      </div>
    );
  }

  const filteredProducts = products.filter((p) => p.category === activeCategory);
  const availableCodes = getAvailableCodes();

  return (
    <main className="min-h-screen bg-[#FAF8F5] pb-12 font-sans text-[#3E352B]">
      {/* แบนเนอร์หัวร้าน */}
      <div className="bg-gradient-to-b from-[#EFE8DF] to-[#FAF8F5] pt-6 pb-4 px-4 border-b border-[#E8DFD5]">
        <div className="max-w-md mx-auto text-center">
          <span className="inline-block px-3 py-1 bg-white/90 text-[#8C6D4F] text-xs font-semibold rounded-full border border-[#E2D5C5] mb-2">
            ใช้เวลาทำ 2–3 วัน • อัดรูปคมชัดพร้อมแพ็ค
          </span>
          <h1 className="text-2xl font-bold text-[#2F271E] tracking-tight">MINIMALGIFT.A</h1>
          <p className="text-xs text-[#6E5D4B] mt-1">
            กรอบรูปมินิมอล • กรอบบานพับ • อัดรูปโพลารอยด์
          </p>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 mt-4 space-y-5">
        {/* แถบชื่อลูกค้า LINE */}
        {profile && (
          <div className="px-3.5 py-2.5 bg-white rounded-xl border border-[#E6DCD0] flex items-center justify-between text-xs">
            <span className="text-[#6E5D4B]">ผู้สั่งซื้อ (LINE):</span>
            <span className="font-bold text-[#2F271E]">{profile.displayName}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* SECTION 1: เลือกหมวดและขนาดสินค้า */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5]">
            <h2 className="text-base font-bold text-[#2F271E] mb-3">1. เลือกประเภทและขนาด</h2>

            {/* แท็บเลือก 3 หมวดตามตารางราคา */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#F4EFE9] p-1 rounded-xl mb-3">
              {[
                { key: "single", label: "กรอบปกติ" },
                { key: "hinge", label: "กรอบบานพับ" },
                { key: "print", label: "อัดรูปแบบแผ่น" },
              ].map((tab) => (
                <button
                  type="button"
                  key={tab.key}
                  onClick={() => handleSelectCategory(tab.key as ProductCategory)}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    activeCategory === tab.key
                      ? "bg-[#9C7654] text-white shadow-sm"
                      : "text-[#6E5D4B] hover:text-[#2F271E]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* รายการขนาดในหมวดที่เลือก */}
            <div className="space-y-2.5">
              {filteredProducts.map((p) => {
                const isSelected = selectedProductId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => handleSelectProduct(p.id)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition ${
                      isSelected
                        ? "border-[#9C7654] bg-[#FCF9F5]"
                        : "border-[#EFE8DF] bg-white hover:border-[#D8C7B4]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={isSelected}
                          onChange={() => handleSelectProduct(p.id)}
                          className="accent-[#9C7654] w-4 h-4"
                        />
                        <div>
                          <span className="font-bold text-sm text-[#2F271E]">{p.name}</span>
                          {p.badge && (
                            <span className="ml-2 px-1.5 py-0.5 bg-[#F4ECE2] text-[#8C6D4F] text-[10px] font-semibold rounded">
                              {p.badge}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-bold text-sm text-[#9C7654]">{p.price}.-</span>
                    </div>
                    <p className="text-xs text-[#6E5D4B] mt-1 pl-6">{p.description}</p>
                  </div>
                );
              })}
            </div>

            {/* จำนวนชิ้น / จำนวนใบ */}
            <div className="mt-4 pt-3 border-t border-[#EFE8DF] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#2F271E]">จำนวนที่สั่ง</div>
                {selectedProduct.minQty && (
                  <div className="text-[11px] text-red-600 font-medium">
                    *สั่งขั้นต่ำ {selectedProduct.minQty} รูปขึ้นไป
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.max(selectedProduct.minQty || 1, q - 1))
                  }
                  className="w-8 h-8 rounded-lg bg-[#F4EFE9] font-bold text-[#2F271E]"
                >
                  -
                </button>
                <input
                  type="number"
                  min={selectedProduct.minQty || 1}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.max(selectedProduct.minQty || 1, Number(e.target.value) || 1))
                  }
                  className="w-16 text-center p-1.5 border border-[#D8C7B4] rounded-lg text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 rounded-lg bg-[#F4EFE9] font-bold text-[#2F271E]"
                >
                  +
                </button>
              </div>
            </div>
          </section>

          {/* SECTION 2: เลือกสีกรอบ (ซ่อนถ้าสั่งอัดรูปแบบแผ่น) */}
          {selectedProduct.category !== "print" && (
            <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5]">
              <h2 className="text-base font-bold text-[#2F271E] mb-3">2. เลือกสีกรอบรูป (3 สี)</h2>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { name: "ขาว", swatch: "bg-white border-gray-300" },
                  { name: "ดำ", swatch: "bg-[#1E1E1E] border-black" },
                  { name: "น้ำตาล", swatch: "bg-[#7B4B2A] border-[#5A351C]" },
                ].map((color) => {
                  const active = selectedColor === color.name;
                  return (
                    <button
                      type="button"
                      key={color.name}
                      onClick={() => setSelectedColor(color.name)}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition ${
                        active ? "border-[#9C7654] bg-[#FCF9F5]" : "border-[#EFE8DF] bg-white"
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-full border-2 ${color.swatch}`}></span>
                      <span className="text-xs font-bold text-[#2F271E]">สี{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* SECTION 3: เลือกรูปแบบลาย A / B / C */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2F271E]">
                {selectedProduct.category === "print" ? "2" : "3"}. เลือกรูปแบบลาย (A / B / C)
              </h2>
              <span className="text-[11px] text-[#8C6D4F]">เปลี่ยนสีพื้นหลังได้</span>
            </div>

            {/* ปุ่มเลือกหมวดลาย */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { key: "FULL", label: "เต็มกรอบ", sub: "ไม่ใส่แบบ", show: true },
                { key: "A", label: "แบบ A", sub: "ไม่เพิ่มคำ", show: !is2x6Product },
                { key: "B", label: "แบบ B", sub: "เพิ่มข้อความ", show: !is2x6Product },
                { key: "C", label: "แบบ C", sub: "Photobooth", show: true },
              ]
                .filter((g) => g.show)
                .map((g) => (
                  <button
                    type="button"
                    key={g.key}
                    onClick={() => {
                      setPatternGroup(g.key as PatternGroup);
                      if (g.key === "A") setSelectedPattern1("A1");
                      if (g.key === "B") setSelectedPattern1("B1");
                      if (g.key === "C") setSelectedPattern1("C1");
                    }}
                    className={`p-2 rounded-xl border-2 text-center transition ${
                      patternGroup === g.key
                        ? "border-[#9C7654] bg-[#FCF9F5]"
                        : "border-[#EFE8DF] bg-white"
                    }`}
                  >
                    <div className="text-xs font-bold text-[#2F271E]">{g.label}</div>
                    <div className="text-[10px] text-[#7A6A58]">{g.sub}</div>
                  </button>
                ))}
            </div>

            {/* เลือกรหัสลาย (รองรับทั้งช่องเดี่ยวและบานพับ 2-3 ช่อง) */}
            {patternGroup !== "FULL" && (
              <div className="space-y-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-[#EFE8DF]">
                <div>
                  <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                    {selectedProduct.slots > 1 ? "เลือกลายช่องที่ 1:" : "เลือกรหัสลาย:"}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCodes.map((code) => (
                      <button
                        type="button"
                        key={code}
                        onClick={() => setSelectedPattern1(code)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          selectedPattern1 === code
                            ? "bg-[#9C7654] text-white border-[#9C7654]"
                            : "bg-white text-[#3E352B] border-[#D8C7B4]"
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedProduct.slots >= 2 && (
                  <div>
                    <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                      เลือกลายช่องที่ 2 (บานพับคู่):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {availableCodes.map((code) => (
                        <button
                          type="button"
                          key={code}
                          onClick={() => setSelectedPattern2(code)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            selectedPattern2 === code
                              ? "bg-[#9C7654] text-white border-[#9C7654]"
                              : "bg-white text-[#3E352B] border-[#D8C7B4]"
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProduct.slots === 3 && (
                  <div>
                    <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                      เลือกลายช่องที่ 3 (3 พับ ตัว N):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {availableCodes.map((code) => (
                        <button
                          type="button"
                          key={code}
                          onClick={() => setSelectedPattern3(code)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            selectedPattern3 === code
                              ? "bg-[#9C7654] text-white border-[#9C7654]"
                              : "bg-white text-[#3E352B] border-[#D8C7B4]"
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isHingeProduct && patternGroup === "B" && (
                  <p className="text-[11px] text-[#8C6D4F]">
                    *รหัส B7, B8, B9 ใส่กรอบบานพับไม่ได้ ระบบจึงซ่อนตัวเลือกดังกล่าวให้อัตโนมัติ
                  </p>
                )}
              </div>
            )}

            {/* ช่องพิมพ์ข้อความ (เฉพาะหมวด B และ C) */}
            {(patternGroup === "B" || patternGroup === "C") && (
              <div>
                <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                  ข้อความที่ต้องการใส่ในแบบ (สูงสุด 25 ตัวอักษร)
                </label>
                <input
                  type="text"
                  maxLength={25}
                  placeholder="เช่น Happy Birthday, Love U, Me"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  className="w-full p-2.5 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
                />
              </div>
            )}

            {/* ช่องแจ้งเปลี่ยนสีพื้นหลัง */}
            <div>
              <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                สีพื้นหลัง (หากไม่ระบุ จะใช้สีตามแบบของร้าน)
              </label>
              <input
                type="text"
                placeholder="เช่น สีตามแบบร้าน, ชมพูพาสเทล, ครีม, ฟ้าอ่อน..."
                value={bgColorNote}
                onChange={(e) => setBgColorNote(e.target.value)}
                className="w-full p-2.5 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
              />
            </div>
          </section>

          {/* SECTION 4: MINI FRAME STUDIO (ห้องทดลองแต่งรูป + Safe Zone 0.5 ซม.) */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border-2 border-[#E2D5C5] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#2F271E]">🎨 ทดลองจัดวางรูปเอง</h2>
                <p className="text-[11px] text-[#6E5D4B]">
                  ล็อกสัดส่วน {selectedProduct.size} + เผื่อขอบปริ้น 0.5 ซม.
                </p>
              </div>
              <label className="px-3 py-1.5 bg-[#9C7654] text-white text-xs font-bold rounded-xl cursor-pointer active:scale-95 transition">
                + เลือกรูปภาพ
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>

            {/* แถบเตือน Safe Zone 0.5 ซม. */}
            <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-[11px] text-red-700 leading-relaxed">
              <strong>เส้นประสีแดง = ระยะเผื่อขอบกรอบ 0.5 ซม.</strong> กรุณาเลื่อนใบหน้าและข้อความให้อยู่ด้านในเส้นประ เพื่อป้องกันขอบกรอบบังภาพเวลาอัดจริง
            </div>

            {/* พื้นที่ Canvas */}
            <div className="flex flex-col items-center bg-[#F3EFEA] p-3 rounded-xl border border-[#E6DCD0]">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="max-w-full h-auto rounded-lg shadow-md touch-none cursor-grab active:cursor-grabbing"
              />

              {/* ปุ่มจำลองขอบกรอบจริง */}
              {selectedProduct.category !== "print" && (
                <button
                  type="button"
                  onPointerDown={() => setPreviewRealFrame(true)}
                  onPointerUp={() => setPreviewRealFrame(false)}
                  onPointerLeave={() => setPreviewRealFrame(false)}
                  className="mt-2.5 px-3 py-1.5 bg-white border border-[#D8C7B4] rounded-full text-xs font-bold text-[#5C4D3C] shadow-sm select-none"
                >
                  👁️ กดค้างเพื่อดูภาพตอนสวมกรอบสี{selectedColor}จริง
                </button>
              )}
            </div>

            {/* เครื่องมือปรับแต่งใน Studio */}
            <div className="space-y-2.5 pt-1">
              {uploadedImg && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-[#5C4D3C] whitespace-nowrap">ซูมรูป:</span>
                  <input
                    type="range"
                    min="0.6"
                    max="2.5"
                    step="0.05"
                    value={imgScale}
                    onChange={(e) => setImgScale(parseFloat(e.target.value))}
                    className="w-full accent-[#9C7654]"
                  />
                </div>
              )}

              {/* จานสีพื้นหลังจำลอง */}
              <div>
                <span className="block text-xs font-bold text-[#5C4D3C] mb-1.5">ลองเปลี่ยนสีพื้นหลัง:</span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {STUDIO_BG_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      onClick={() => {
                        setStudioBgHex(c.hex);
                        setBgColorNote(c.name);
                      }}
                      title={c.name}
                      style={{ backgroundColor: c.hex }}
                      className={`w-7 h-7 rounded-full border-2 flex-shrink-0 ${
                        studioBgHex === c.hex ? "border-[#9C7654] scale-110" : "border-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* สีตัวอักษร (ถ้ามีข้อความ) */}
              {(patternGroup === "B" || patternGroup === "C") && customText.trim() && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#5C4D3C]">สีตัวอักษร (ลากย้ายตำแหน่งได้):</span>
                  {["#3E352B", "#FFFFFF", "#D81B60", "#1E88E5"].map((tc) => (
                    <button
                      type="button"
                      key={tc}
                      onClick={() => setTextColor(tc)}
                      style={{ backgroundColor: tc }}
                      className={`w-6 h-6 rounded-full border ${
                        textColor === tc ? "ring-2 ring-[#9C7654]" : "border-gray-300"
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* ปุ่มบันทึกรูปลงเครื่อง */}
              <button
                type="button"
                onClick={handleDownloadStudioImage}
                className="w-full py-2.5 bg-[#EFE8DF] hover:bg-[#E5DBD0] text-[#2F271E] font-bold text-xs rounded-xl border border-[#D8C7B4] transition"
              >
                {hasDownloadedDesign
                  ? "✓ บันทึกรูปตัวอย่างลงเครื่องแล้ว (ส่งพร้อมสลิปในแชท)"
                  : "📥 บันทึกรูปที่แต่งเสร็จแล้วลงเครื่อง"}
              </button>
            </div>
          </section>

          {/* SECTION 5: วิธีรับสินค้าและค่าจัดส่ง */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-[#EAE0D5] space-y-3">
            <h2 className="text-base font-bold text-[#2F271E]">วิธีรับสินค้าและจัดส่ง</h2>

            <div className="space-y-2">
              <label
                className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer ${
                  deliveryMethod === "pickup" ? "border-[#9C7654] bg-[#FCF9F5]" : "border-[#EFE8DF]"
                }`}
              >
                <input
                  type="radio"
                  checked={deliveryMethod === "pickup"}
                  onChange={() => {
                    setDeliveryMethod("pickup");
                    setIsRemoteArea(false);
                  }}
                  className="mt-1 accent-[#9C7654]"
                />
                <div className="text-sm">
                  <div className="font-bold text-[#2F271E]">รับเองหน้าร้าน (ฟรี)</div>
                  <div className="text-xs text-[#6E5D4B]">พิกัด: หลังโรบินสัน บุรีรัมย์</div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer ${
                  deliveryMethod === "shipping" ? "border-[#9C7654] bg-[#FCF9F5]" : "border-[#EFE8DF]"
                }`}
              >
                <input
                  type="radio"
                  checked={deliveryMethod === "shipping"}
                  onChange={() => setDeliveryMethod("shipping")}
                  className="mt-1 accent-[#9C7654]"
                />
                <div className="text-sm">
                  <div className="font-bold text-[#2F271E]">จัดส่งพัสดุ (50.-)</div>
                  <div className="text-xs text-[#6E5D4B]">ใช้เวลาทำ 2–3 วัน แพ็คห่อกันกระแทกอย่างดี</div>
                </div>
              </label>
            </div>

            {deliveryMethod === "shipping" && (
              <div className="space-y-3 pt-1">
                <label className="flex items-center gap-2.5 p-2.5 bg-[#FAF8F5] rounded-xl border border-[#E2D5C5] cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={isRemoteArea}
                    onChange={(e) => setIsRemoteArea(e.target.checked)}
                    className="accent-[#9C7654] w-4 h-4"
                  />
                  <span className="font-semibold text-[#5C4D3C]">
                    พื้นที่ห่างไกล / เกาะ / ดอย (+50.-)
                  </span>
                </label>

                <div>
                  <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                    ชื่อ-นามสกุล และที่อยู่จัดส่ง *
                  </label>
                  <textarea
                    placeholder="ระบุชื่อผู้รับ บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={3}
                    className="w-full p-3 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#5C4D3C] mb-1">เบอร์โทรศัพท์ติดต่อ *</label>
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
              <label className="block text-xs font-bold text-[#5C4D3C] mb-1">
                หมายเหตุเพิ่มเติมถึงร้าน (ถ้ามี)
              </label>
              <input
                type="text"
                placeholder="เช่น วันที่ต้องการใช้งาน..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full p-3 border border-[#D8C7B4] rounded-xl text-sm focus:outline-none focus:border-[#9C7654]"
              />
            </div>
          </section>

          {/* SECTION 6: สรุปยอดชำระและกติกาการส่งรูป */}
          <section className="bg-white p-4 rounded-2xl shadow-sm border-2 border-[#E2D5C5] space-y-3">
            <h3 className="font-bold text-base text-[#2F271E] border-b border-[#EFE8DF] pb-2">
              สรุปรายการสั่งซื้อ
            </h3>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6E5D4B]">
                  {selectedProduct.name} x{quantity}
                </span>
                <span className="font-medium">{subTotal} บาท</span>
              </div>
              {selectedProduct.category !== "print" && (
                <div className="flex justify-between text-xs text-[#6E5D4B]">
                  <span>สีกรอบ / ลาย:</span>
                  <span>
                    สี{selectedColor} • {getPatternSummary()}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#6E5D4B]">ค่าจัดส่ง</span>
                <span className="font-medium">{shippingFee === 0 ? "ฟรี" : `${shippingFee} บาท`}</span>
              </div>
              <div className="flex justify-between font-bold text-lg text-[#9C7654] pt-2 border-t border-[#EFE8DF]">
                <span>ยอดชำระสุทธิ</span>
                <span>{totalPrice} บาท</span>
              </div>
            </div>

            {/* บัญชีธนาคารออมสิน */}
            <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E2D5C5] text-center">
              <p className="text-xs text-[#6E5D4B] mb-1">โอนชำระเงินเข้าบัญชี</p>
              <p className="font-bold text-base text-pink-600">ธนาคารออมสิน (GSB)</p>
              <div className="flex items-center justify-center gap-2 my-1">
                <span className="font-bold text-xl tracking-wider text-[#2F271E]">020376094502</span>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="px-2.5 py-1 bg-[#9C7654] text-white text-xs font-semibold rounded-lg"
                >
                  {copiedAccount ? "คัดลอกแล้ว ✓" : "คัดลอก"}
                </button>
              </div>
              <p className="text-xs text-[#5C4D3C]">ชื่อบัญชี: ศักดา สิงหฤทธิ์</p>
            </div>

            {/* กติกาสำคัญ: ส่งรูปแล้วแก้ไม่ได้ (แก้ไขเสีย 20 บาท) */}
            <label className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-300 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={agreeNoEditRule}
                onChange={(e) => setAgreeNoEditRule(e.target.checked)}
                className="mt-0.5 accent-[#9C7654] w-4 h-4 flex-shrink-0"
                required
              />
              <span className="text-xs text-amber-950 leading-relaxed">
                <strong>รับทราบเงื่อนไข:</strong> ใช้เวลาทำ 2–3 วัน และ{" "}
                <span className="underline font-bold text-red-700">
                  เมื่อส่งรูปแล้วไม่สามารถแก้ไขได้ทุกกรณี หากต้องการแก้ไขภาพมีค่าบริการ 20 บาท
                </span>
              </span>
            </label>
          </section>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 rounded-xl font-bold text-white text-base transition ${
              isSubmitting
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-[#9C7654] hover:bg-[#856243] shadow-md active:scale-[0.99]"
            }`}
          >
            {isSubmitting ? "กำลังบันทึกออเดอร์..." : "ยืนยันออเดอร์ (ส่งสลิปและรูปในแชท)"}
          </button>
        </form>
      </div>
    </main>
  );
}