import type { LevelTwoReading, LevelTwoReadingQuestion, LevelTwoReadingSentence } from "@/data/level-two-lessons";
import { readingLine as line } from "@/data/reading-lines";

/**
 * Khalid's family: the reading text and thirteen questions of Lesson 20.
 *
 * The text and questions are the teacher's board, with his own two fixes. The
 * board gives no answers; the model answers here reuse the text's wording.
 */
const TEXT: readonly LevelTwoReadingSentence[] = [
  line("family-six", "Khalid’s family is made up of six members: Khalid, the father, the mother, an older brother, an older sister and a younger sister.", `
    أُسْرَةُ | usratu | the family (of) | n
    خَالِدٍ | khālidin | Khalid | n
    تَتَكَوَّنُ | tatakawwanu | is made up, consists | v
    مِنْ | min | of, from | c
    سِتَّةِ | sittati | six | n
    أَفْرَادٍ: | afrādin | members, individuals | n
    خَالِدٌ | khālidun | Khalid | n
    وَالأَبُ | wal-abu | and the father | n
    وَالأُمُّ | wal-ummu | and the mother | n
    وَأَخٌ | wa-akhun | and a brother | n
    كَبِيرٌ | kabīrun | older, big (m.) | a
    وَأُخْتٌ | wa-ukhtun | and a sister | n
    كَبِيرَةٌ | kabīratun | older, big (f.) | a
    وَأُخْتٌ | wa-ukhtun | and a sister | n
    صَغِيرَةٌ. | ṣaghīratun | younger, small (f.) | a`),
  line("family-parents", "The father works as a doctor in the hospital, and the mother works as a teacher in the school.", `
    يَعْمَلُ | yaʿmalu | he works | v
    الأَبُ | l-abu | the father | n
    طَبِيبًا | ṭabīban | (as) a doctor | n
    فِي | fī | in | c
    المُسْتَشْفَى، | l-mustashfā | the hospital | n
    وَتَعْمَلُ | wa-taʿmalu | and she works | v
    الأُمُّ | l-ummu | the mother | n
    مُدَرِّسَةً | mudarrisatan | (as) a teacher (f.) | n
    فِي | fī | in | c
    المَدْرَسَةِ. | l-madrasah | the school | n`),
  line("family-brother", "The brother works as an engineer.", `
    وَيَعْمَلُ | wa-yaʿmalu | and he works | v
    الأَخُ | l-akhu | the brother | n
    مُهَنْدِسًا. | muhandisan | (as) an engineer | n`),
  line("family-older-sister", "The older sister is a student at the Rahmaniyyah school, on the Uṣūl al-ʿIlm programme, and she wants to be a student of knowledge.", `
    وَالأُخْتُ | wal-ukhtu | and the sister | n
    الكَبِيرَةُ | l-kabīratu | the older, the big (f.) | a
    طَالِبَةٌ | ṭālibatun | a student (f.) | n
    فِي | fī | in, at | c
    المَدْرَسَةِ | l-madrasati | the school | n
    الرَّحْمَانِيَّةِ | r-raḥmāniyyati | Rahmaniyyah (the school’s name) | a
    فِي | fī | in, on | c
    بَرْنَامَجِ | barnāmaji | the programme (of) | n
    أُصُولِ | uṣūli | the foundations (of) | n
    العِلْمِ، | l-ʿilmi | knowledge | n
    وَهِيَ | wa-hiya | and she | c
    تُرِيدُ | turīdu | she wants | v
    أَنْ | an | to, that | c
    تَكُونَ | takūna | she be, become | v
    طَالِبَةَ | ṭālibata | a student (f.) (of) | n
    عِلْمٍ. | ʿilm | knowledge | n`),
  line("family-school", "The younger sister is a pupil at the primary school, and Khalid is a student at the secondary school.", `
    وَالأُخْتُ | wal-ukhtu | and the sister | n
    الصَّغِيرَةُ | ṣ-ṣaghīratu | the younger, the small (f.) | a
    تِلْمِيذَةٌ | tilmīdhatun | a pupil (f.) | n
    فِي | fī | in, at | c
    المَدْرَسَةِ | l-madrasati | the school | n
    الاِبْتِدَائِيَّةِ. | l-ibtidāʾiyyati | primary | a
    وَخَالِدٌ | wa-khālidun | and Khalid | n
    طَالِبٌ | ṭālibun | a student (m.) | n
    فِي | fī | in, at | c
    المَدْرَسَةِ | l-madrasati | the school | n
    الثَّانَوِيَّةِ. | th-thānawiyyah | secondary | a`),
  line("family-subjects", "At school the younger sister learns reading, writing and arithmetic, and Khalid learns history, geography, literature, English and Islamic culture.", `
    تَتَعَلَّمُ | tataʿallamu | she learns | v
    الأُخْتُ | l-ukhtu | the sister | n
    الصَّغِيرَةُ | ṣ-ṣaghīratu | the younger, the small (f.) | a
    فِي | fī | in, at | c
    المَدْرَسَةِ | l-madrasati | the school | n
    القِرَاءَةَ | l-qirāʾata | reading | n
    وَالكِتَابَةَ | wal-kitābata | and writing | n
    وَالحِسَابَ، | wal-ḥisāba | and arithmetic | n
    وَيَتَعَلَّمُ | wa-yataʿallamu | and he learns | v
    خَالِدٌ | khālidun | Khalid | n
    فِي | fī | in, at | c
    المَدْرَسَةِ | l-madrasati | the school | n
    التَّارِيخَ | t-tārīkha | history | n
    وَالجُغْرَافِيَا | wal-jughrāfiyā | and geography | n
    وَالأَدَبَ | wal-adaba | and literature | n
    وَاللُّغَةَ | wal-lughata | and the language | n
    الإِنْجِلِيزِيَّةَ | l-injilīziyyata | English | a
    وَالثَّقَافَةَ | wath-thaqāfata | and culture | n
    الإِسْلَامِيَّةَ. | l-islāmiyyah | Islamic | a`),
  line("family-evening", "In the evening Khalid and his younger sister go to the mosque to memorise the Noble Qur’an.", `
    فِي | fī | in | c
    المَسَاءِ | l-masāʾi | the evening | n
    يَذْهَبُ | yadhhabu | he goes | v
    خَالِدٌ | khālidun | Khalid | n
    وَأُخْتُهُ | wa-ukhtuhu | and his sister | n
    الصَّغِيرَةُ | ṣ-ṣaghīratu | the younger, the small (f.) | a
    إِلَى | ilā | to | c
    المَسْجِدِ | l-masjidi | the mosque | n
    لِحِفْظِ | li-ḥifẓi | to memorise (lit. for the memorising of) | n
    القُرْآنِ | l-qurʾāni | the Qur’an | n
    الكَرِيمِ. | l-karīm | noble | a`),
];

const KHALID_MIN = "خَالِدٍ | khālidin | Khalid | n";
const SCHOOL = "المَدْرَسَةِ | l-madrasati | the school | n";

const QUESTIONS: readonly LevelTwoReadingQuestion[] = [
  {
    id: "family-q-members",
    sentenceId: "family-six",
    question: line("family-q-members-question", "Who is Khalid’s family made up of?", `
      مِمَّنْ | mimman | of whom (مِنْ + مَنْ) | c
      تَتَكَوَّنُ | tatakawwanu | is made up, consists | v
      أُسْرَةُ | usratu | the family (of) | n
      خَالِدٍ؟ | khālid | Khalid | n`),
    answer: line("family-q-members-answer", "Khalid’s family is made up of Khalid, the father, the mother, an older brother, an older sister and a younger sister.", `
      تَتَكَوَّنُ | tatakawwanu | is made up, consists | v
      أُسْرَةُ | usratu | the family (of) | n
      ${KHALID_MIN}
      مِنْ | min | of, from | c
      ${KHALID_MIN}
      وَالأَبِ | wal-abi | and the father | n
      وَالأُمِّ | wal-ummi | and the mother | n
      وَأَخٍ | wa-akhin | and a brother | n
      كَبِيرٍ | kabīrin | older, big (m.) | a
      وَأُخْتٍ | wa-ukhtin | and a sister | n
      كَبِيرَةٍ | kabīratin | older, big (f.) | a
      وَأُخْتٍ | wa-ukhtin | and a sister | n
      صَغِيرَةٍ. | ṣaghīrah | younger, small (f.) | a`),
  },
  {
    id: "family-q-father",
    sentenceId: "family-parents",
    question: line("family-q-father-question", "What does the father do?", `
      مَاذَا | mādhā | what | c
      يَعْمَلُ | yaʿmalu | he works | v
      الأَبُ؟ | l-ab | the father | n`),
    answer: line("family-q-father-answer", "The father works as a doctor in the hospital.", `
      يَعْمَلُ | yaʿmalu | he works | v
      الأَبُ | l-abu | the father | n
      طَبِيبًا | ṭabīban | (as) a doctor | n
      فِي | fī | in | c
      المُسْتَشْفَى. | l-mustashfā | the hospital | n`),
  },
  {
    id: "family-q-mother",
    sentenceId: "family-parents",
    question: line("family-q-mother-question", "What does the mother do?", `
      مَاذَا | mādhā | what | c
      تَعْمَلُ | taʿmalu | she works | v
      الأُمُّ؟ | l-umm | the mother | n`),
    answer: line("family-q-mother-answer", "The mother works as a teacher in the school.", `
      تَعْمَلُ | taʿmalu | she works | v
      الأُمُّ | l-ummu | the mother | n
      مُدَرِّسَةً | mudarrisatan | (as) a teacher (f.) | n
      فِي | fī | in | c
      المَدْرَسَةِ. | l-madrasah | the school | n`),
  },
  {
    id: "family-q-brother",
    sentenceId: "family-brother",
    question: line("family-q-brother-question", "What does the brother do?", `
      مَاذَا | mādhā | what | c
      يَعْمَلُ | yaʿmalu | he works | v
      الأَخُ؟ | l-akh | the brother | n`),
    answer: line("family-q-brother-answer", "The brother works as an engineer.", `
      يَعْمَلُ | yaʿmalu | he works | v
      الأَخُ | l-akhu | the brother | n
      مُهَنْدِسًا. | muhandisan | (as) an engineer | n`),
  },
  {
    id: "family-q-older-where",
    sentenceId: "family-older-sister",
    question: line("family-q-older-where-question", "Where does the older sister study?", `
      أَيْنَ | ayna | where | c
      تَدْرُسُ | tadrusu | she studies | v
      الأُخْتُ | l-ukhtu | the sister | n
      الكَبِيرَةُ؟ | l-kabīrah | the older, the big (f.) | a`),
    answer: line("family-q-older-where-answer", "The older sister studies at the Rahmaniyyah school.", `
      تَدْرُسُ | tadrusu | she studies | v
      الأُخْتُ | l-ukhtu | the sister | n
      الكَبِيرَةُ | l-kabīratu | the older, the big (f.) | a
      فِي | fī | in, at | c
      ${SCHOOL}
      الرَّحْمَانِيَّةِ. | r-raḥmāniyyah | Rahmaniyyah (the school’s name) | a`),
  },
  {
    id: "family-q-older-wants",
    sentenceId: "family-older-sister",
    question: line("family-q-older-wants-question", "What does the older sister want to do?", `
      مَاذَا | mādhā | what | c
      تُرِيدُ | turīdu | she wants | v
      الأُخْتُ | l-ukhtu | the sister | n
      الكَبِيرَةُ | l-kabīratu | the older, the big (f.) | a
      أَنْ | an | to, that | c
      تَعْمَلَ؟ | taʿmal | she work, do (after أَنْ) | v`),
    answer: line("family-q-older-wants-answer", "She wants to be a student of knowledge.", `
      تُرِيدُ | turīdu | she wants | v
      أَنْ | an | to, that | c
      تَكُونَ | takūna | she be, become | v
      طَالِبَةَ | ṭālibata | a student (f.) (of) | n
      عِلْمٍ. | ʿilm | knowledge | n`),
  },
  {
    id: "family-q-younger-where",
    sentenceId: "family-school",
    question: line("family-q-younger-where-question", "Where does the younger sister learn?", `
      أَيْنَ | ayna | where | c
      تَتَعَلَّمُ | tataʿallamu | she learns | v
      الأُخْتُ | l-ukhtu | the sister | n
      الصَّغِيرَةُ؟ | ṣ-ṣaghīrah | the younger, the small (f.) | a`),
    answer: line("family-q-younger-where-answer", "The younger sister learns at the primary school.", `
      تَتَعَلَّمُ | tataʿallamu | she learns | v
      الأُخْتُ | l-ukhtu | the sister | n
      الصَّغِيرَةُ | ṣ-ṣaghīratu | the younger, the small (f.) | a
      فِي | fī | in, at | c
      ${SCHOOL}
      الاِبْتِدَائِيَّةِ. | l-ibtidāʾiyyah | primary | a`),
  },
  {
    id: "family-q-younger-what",
    sentenceId: "family-subjects",
    question: line("family-q-younger-what-question", "What does the younger sister learn?", `
      مَاذَا | mādhā | what | c
      تَتَعَلَّمُ | tataʿallamu | she learns | v
      الأُخْتُ | l-ukhtu | the sister | n
      الصَّغِيرَةُ؟ | ṣ-ṣaghīrah | the younger, the small (f.) | a`),
    answer: line("family-q-younger-what-answer", "She learns reading, writing and arithmetic.", `
      تَتَعَلَّمُ | tataʿallamu | she learns | v
      القِرَاءَةَ | l-qirāʾata | reading | n
      وَالكِتَابَةَ | wal-kitābata | and writing | n
      وَالحِسَابَ. | wal-ḥisāb | and arithmetic | n`),
  },
  {
    id: "family-q-khalid-where",
    sentenceId: "family-school",
    question: line("family-q-khalid-where-question", "Where does Khalid study?", `
      أَيْنَ | ayna | where | c
      يَدْرُسُ | yadrusu | he studies | v
      خَالِدٌ؟ | khālid | Khalid | n`),
    answer: line("family-q-khalid-where-answer", "Khalid studies at the secondary school.", `
      يَدْرُسُ | yadrusu | he studies | v
      خَالِدٌ | khālidun | Khalid | n
      فِي | fī | in, at | c
      ${SCHOOL}
      الثَّانَوِيَّةِ. | th-thānawiyyah | secondary | a`),
  },
  {
    id: "family-q-khalid-what",
    sentenceId: "family-subjects",
    question: line("family-q-khalid-what-question", "What does Khalid learn at school?", `
      مَاذَا | mādhā | what | c
      يَتَعَلَّمُ | yataʿallamu | he learns | v
      خَالِدٌ | khālidun | Khalid | n
      فِي | fī | in, at | c
      المَدْرَسَةِ؟ | l-madrasah | the school | n`),
    answer: line("family-q-khalid-what-answer", "He learns history, geography, literature, English and Islamic culture.", `
      يَتَعَلَّمُ | yataʿallamu | he learns | v
      التَّارِيخَ | t-tārīkha | history | n
      وَالجُغْرَافِيَا | wal-jughrāfiyā | and geography | n
      وَالأَدَبَ | wal-adaba | and literature | n
      وَاللُّغَةَ | wal-lughata | and the language | n
      الإِنْجِلِيزِيَّةَ | l-injilīziyyata | English | a
      وَالثَّقَافَةَ | wath-thaqāfata | and culture | n
      الإِسْلَامِيَّةَ. | l-islāmiyyah | Islamic | a`),
  },
  {
    id: "family-q-evening-where",
    sentenceId: "family-evening",
    question: line("family-q-evening-where-question", "Where does Khalid go in the evening?", `
      إِلَى | ilā | to | c
      أَيْنَ | ayna | where | c
      يَذْهَبُ | yadhhabu | he goes | v
      خَالِدٌ | khālidun | Khalid | n
      فِي | fī | in | c
      المَسَاءِ؟ | l-masāʾ | the evening | n`),
    answer: line("family-q-evening-where-answer", "Khalid goes to the mosque in the evening.", `
      يَذْهَبُ | yadhhabu | he goes | v
      خَالِدٌ | khālidun | Khalid | n
      إِلَى | ilā | to | c
      المَسْجِدِ | l-masjidi | the mosque | n
      فِي | fī | in | c
      المَسَاءِ. | l-masāʾ | the evening | n`),
  },
  {
    id: "family-q-evening-who",
    sentenceId: "family-evening",
    question: line("family-q-evening-who-question", "Who does Khalid go to the mosque with?", `
      مَعَ | maʿa | with | c
      مَنْ | man | who, whom | c
      يَذْهَبُ | yadhhabu | he goes | v
      خَالِدٌ | khālidun | Khalid | n
      إِلَى | ilā | to | c
      المَسْجِدِ؟ | l-masjid | the mosque | n`),
    answer: line("family-q-evening-who-answer", "Khalid goes with his younger sister.", `
      يَذْهَبُ | yadhhabu | he goes | v
      خَالِدٌ | khālidun | Khalid | n
      مَعَ | maʿa | with | c
      أُخْتِهِ | ukhtihi | his sister | n
      الصَّغِيرَةِ. | ṣ-ṣaghīrah | the younger, the small (f.) | a`),
  },
  {
    id: "family-q-evening-why",
    sentenceId: "family-evening",
    question: line("family-q-evening-why-question", "Why does Khalid go to the mosque?", `
      لِمَاذَا | li-mādhā | why | c
      يَذْهَبُ | yadhhabu | he goes | v
      خَالِدٌ | khālidun | Khalid | n
      إِلَى | ilā | to | c
      المَسْجِدِ؟ | l-masjid | the mosque | n`),
    answer: line("family-q-evening-why-answer", "He goes to the mosque to memorise the Noble Qur’an.", `
      يَذْهَبُ | yadhhabu | he goes | v
      إِلَى | ilā | to | c
      المَسْجِدِ | l-masjidi | the mosque | n
      لِحِفْظِ | li-ḥifẓi | to memorise (lit. for the memorising of) | n
      القُرْآنِ | l-qurʾāni | the Qur’an | n
      الكَرِيمِ. | l-karīm | noble | a`),
  },
];

export const LEVEL_TWO_KHALIDS_FAMILY: LevelTwoReading = {
  slug: "khalids-family",
  title: "Khalid’s family",
  shortTitle: "Khalid’s family",
  titleArabic: "أُسْرَةُ خَالِدٍ",
  source: "Reading text and questions from Lesson 20 (Ustadh Abdulrahman Hassan); the model answers reuse the text’s wording",
  reviewStatus: "normalised",
  sentences: TEXT,
  english: TEXT.map((sentence) => sentence.english).join(" "),
  questionsHeading: line("family-questions-heading", "Answer the following questions.", `
    أَجِبْ | ajib | answer! | v
    عَنِ | ʿani | (about) | c
    الأَسْئِلَةِ | l-asʾilati | the questions | n
    الآتِيَةِ: | l-ātiyah | the following | a`),
  questions: QUESTIONS,
  notes: [
    "كَبِير and صَغِير mean “big” and “small”, but with brothers and sisters they mean “older” and “younger”.",
    "An adjective copies its noun: أُخْتٌ كَبِيرَةٌ (an older sister) has no ال, and الأُخْتُ الكَبِيرَةُ (the older sister) has ال on both words.",
    "The job after يَعْمَلُ takes fatḥatayn: يَعْمَلُ الأَبُ طَبِيبًا, “the father works as a doctor”.",
  ],
};
