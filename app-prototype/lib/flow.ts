// 阶段0 假流程的状态机。无网络、无持久化。
export type FlowStep = "home" | "scanning" | "noting" | "mozaiCatch" | "shareCard";

export interface MockBook {
  isbn: string;
  title: string;
  author: string;
  category: "童话" | "科普" | "冒险" | "成长";
  coverColor: string; // 占位封面底色（阶段0不放真实封面）
}

export interface MockIsland {
  id: string;
  bookTitle: string;
  noteCount: number; // 仅用于画岛上有几样东西，不在界面裸露为数字
}

export type MozaiScene = "ignite" | "catch" | "miss";
