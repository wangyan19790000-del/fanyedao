import { MockBook, MockIsland, MozaiScene } from "./flow";

export const scannedBook: MockBook = {
  isbn: "9787544291200",
  title: "夏洛的网",
  author: "E.B. 怀特",
  category: "童话",
  coverColor: "#ffd24a",
};

// 首屏已有的岛（营造「已经积累过」的感觉，不显示任何计数数字）
export const existingIslands: MockIsland[] = [
  { id: "i1", bookTitle: "神奇校车", noteCount: 2 },
  { id: "i2", bookTitle: "小王子", noteCount: 1 },
  { id: "i3", bookTitle: "昆虫记", noteCount: 3 },
];

// 墨仔文案：按场景取，阶段0只用「中年级」一档
export const mozaiLines: Record<MozaiScene, string[]> = {
  ignite: ["又是你！今天那本书，我昨晚偷偷翻了一页……算了不剧透。去读吧。"],
  catch: [
    "哈，你是第一个这么说它的人，我偷偷同意。",
    "这个角度我没想到。你说它下一步还会这样吗？",
  ],
  miss: ["我把你上次那句话记在岛上了，它好像冒芽了。不催你，就是有点好奇那本书后来咋样了。"],
};

// 墨仔接住后给的轻选项（点一下即可，不打字）
export const catchChoices = ["我也这么觉得", "才不是呢", "我再想想"];
