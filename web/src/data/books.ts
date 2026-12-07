import { Book } from "../types";

export const BOOKS: Book[] = [
  {
    id: "diwan-al-mutanabbi",
    title: "ديوان المتنبي",
    author: "أبو الطيب المتنبي",
    language: "ar",
    category: "poetry",
    description: "الديوان الكامل لشاعر العربية الأكبر، مرتب على القوافي ومشكول للإلقاء الشعري الرصين.",
    voiceName: "أبو الطيب",
    chapters: [
      {
        id: "qafiya-meem",
        title: "على قدر أهل العزم تأتي العزائم",
        audioUrl: "/audio/samples/mutanabbi-sample.mp3",
        verses: [
          {
            sadr: "عَلَى قَدْرِ أَهْلِ العَزْمِ تَأْتِي العَزَائِمُ",
            ajuz: "وَتَأْتِي عَلَى قَدْرِ الكِرَامِ المَكَارِمُ"
          },
          {
            sadr: "وَتَعْظُمُ فِي عَيْنِ الصَّغِيرِ صِغَارُهَا",
            ajuz: "وَتَصْغُرُ فِي عَيْنِ العَظِيمِ العَظَائِمُ"
          }
        ]
      }
    ]
  },
  {
    id: "the-great-gatsby-en",
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    language: "en",
    category: "classic",
    description: "The complete classic novel of the Jazz Age, exploring ambition, love, and illusion.",
    voiceName: "Arthur",
    translatedToId: "the-great-gatsby-ar",
    chapters: [
      {
        id: "chapter-1",
        title: "Chapter I",
        audioUrl: "/audio/samples/gatsby-sample.mp3",
        paragraphs: [
          "In my younger and more vulnerable years my father gave me some advice that I have been turning over in my mind ever since.",
          "“Whenever you feel like criticizing any one,” he told me, “just remember that all the people in this world haven’t had the advantages that you’ve had.”"
        ]
      }
    ]
  },
  {
    id: "the-great-gatsby-ar",
    title: "غاتسبي العظيم (مترجم)",
    author: "ف. سكوت فيتزجيرالد",
    language: "ar",
    category: "translated",
    description: "الترجمة العربية الكاملة للرواية الإنجليزية الكلاسيكية غاتسبي العظيم.",
    voiceName: "شاكر",
    translatedFromId: "the-great-gatsby-en",
    chapters: [
      {
        id: "chapter-1-ar",
        title: "الفصل الأول",
        audioUrl: "/audio/samples/mutanabbi-sample.mp3",
        paragraphs: [
          "في سنوات شبابي الأولى والأكثر تأثراً، أسدى إليّ والدي نصيحةً ظللتُ أقلّبها في ذهني منذ ذلك الحين.",
          "قال لي: «كلما شعرتَ برغبةٍ في انتقاد أحد، تذكّر فحسب أن ليس كل الناس في هذا العالم قد حظوا بالمزايا التي حظيتَ بها»."
        ]
      }
    ]
  }
];

export const CATEGORY_LABELS: Record<string, string> = {
  all: "الكل",
  poetry: "شعر",
  novel: "روايات",
  heritage: "أدب وتراث",
  classic: "كلاسيكيات إنجليزية",
  translated: "مترجم للعربية"
};
