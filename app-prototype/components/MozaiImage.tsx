import Image from "next/image";

// 墨仔表情（对应 public/mozai/ 下的透明 PNG）
export type MozaiMood = "happy" | "talk" | "think" | "miss" | "wow";

export default function MozaiImage({
  mood = "happy",
  size = 120,
}: {
  mood?: MozaiMood;
  size?: number;
}) {
  return (
    <div
      className="mozai-float"
      style={{ width: size, height: size }}
    >
      <Image
        src={`/mozai/mozai-${mood}.png`}
        alt="墨仔"
        width={size}
        height={size}
        priority
        className="h-full w-full object-contain select-none"
        draggable={false}
      />
    </div>
  );
}
