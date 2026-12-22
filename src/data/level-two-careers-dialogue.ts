import type { LevelTwoReading, LevelTwoReadingQuestion, LevelTwoReadingSentence } from "@/data/level-two-lessons";
import { readingLine as line } from "@/data/reading-lines";

/**
 * What do you want to be? The class dialogue and seven questions of Lesson 21.
 *
 * The dialogue is the teacher's board. مُحَامِيًا and المُحَامِيَ are written
 * without the shaddah the board has on the yāʾ. The answers to the questions
 * are the dialogue's own لِأَنَّ sentences.
 */
const said = (name: string, translit: string, english: string, and = false) =>
  `${and ? "وَقَالَ | wa-qāla | and he said" : "قَالَ | qāla | he said"} | v
   ${name}: | ${translit} | ${english} | n`;
const TEACHER = said("المُعَلِّمُ", "l-muʿallimu", "the teacher");
const I_WANT = `أُرِيدُ | urīdu | I want | v
  أَنْ | an | to, that | c
  أَكُونَ | akūna | I be, become | v`;
const WHY_WANT = `لِمَاذَا | li-mādhā | why | c
  تُرِيدُ | turīdu | you want (m.) | v
  أَنْ | an | to, that | c
  تَكُونَ | takūna | you be, become (m.) | v`;
const RAHMANIYYAH = `فِي | fī | in, at | c
  المَدْرَسَةِ | l-madrasati | the school | n`;
const QURAN = (mark: string) => `لِلْقُرْآنِ | lil-qurʾāni | of (lit. for) the Qur’an | n
  الكَرِيمِ${mark} | l-karīm | noble | a`;

const LAWYER_WHY = `لِأَنَّ | li-anna | because | c
  المُحَامِيَ | l-muḥāmiya | the lawyer | n
  يُدَافِعُ | yudāfiʿu | he defends | v
  عَنِ | ʿani | (defends) for, about | c
  الحَقِّ. | l-ḥaqq | what is right, the truth | n`;
const JOURNALIST_WHY = `لِأَنَّ | li-anna | because | c
  الصَّحَفِيَّ | ṣ-ṣaḥafiyya | the journalist | n
  يَنْشُرُ | yanshuru | he publishes | v
  الحَقَائِقَ. | l-ḥaqāʾiq | the facts | n`;
const DOCTOR_WHY = `لِأَنَّ | li-anna | because | c
  الطَّبِيبَ | ṭ-ṭabība | the doctor | n
  يُعَالِجُ | yuʿāliju | he treats | v
  المَرْضَى. | l-marḍā | the sick, the patients | n`;
const TEACHER_WHY = `لِأَنَّ | li-anna | because | c
  المُعَلِّمَ | l-muʿallima | the teacher | n
  يُعَلِّمُ | yuʿallimu | he teaches | v
  التَّلَامِيذَ | t-talāmīdha | the pupils | n
  القِرَاءَةَ | l-qirāʾata | reading | n
  وَالكِتَابَةَ | wal-kitābata | and writing | n
  وَالحِسَابَ | wal-ḥisāba | and arithmetic | n
  وَالتَّارِيخَ | wat-tārīkha | and history | n
  وَالجُغْرَافِيَا. | wal-jughrāfiyā | and geography | n`;
const USTADH_WHY = `لِأَنَّ | li-anna | because | c
  أُسْتَاذَ | ustādha | the teacher, professor (of) | n
  المَدْرَسَةِ | l-madrasati | the school | n
  الرَّحْمَانِيَّةِ | r-raḥmāniyyati | Rahmaniyyah (the school’s name) | a
  يُعَلِّمُ | yuʿallimu | he teaches | v
  الطُّلَّابَ | ṭ-ṭullāba | the students | n
  الأَدَبَ | l-adaba | literature | n
  وَاللُّغَةَ | wal-lughata | and the language | n
  العَرَبِيَّةَ | l-ʿarabiyyata | Arabic | a
  وَالثَّقَافَةَ | wath-thaqāfata | and culture | n
  الإِسْلَامِيَّةَ. | l-islāmiyyah | Islamic | a`;
const QURAN_WHY = `لِأَنَّ | li-anna | because | c
  النَّبِيَّ | n-nabiyya | the Prophet | n
  صَلَّى | ṣallā | may He send blessings | v
  اللهُ | llāhu | Allah | n
  عَلَيْهِ | ʿalayhi | upon him | c
  وَسَلَّمَ | wa-sallama | and grant peace | v
  قَالَ: | qāla | he said | v
  «خَيْرُكُمْ | khayrukum | the best of you | n
  مَنْ | man | (is) the one who | c
  تَعَلَّمَ | taʿallama | learnt, learns | v
  القُرْآنَ | l-qurʾāna | the Qur’an | n
  وَعَلَّمَهُ». | wa-ʿallamah | and taught it, teaches it | v`;

const DIALOGUE: readonly LevelTwoReadingSentence[] = [
  line("careers-ask", "The teacher came into the classroom and asked every student: “What do you want to be?”", `
    دَخَلَ | dakhala | he entered | v
    المُعَلِّمُ | l-muʿallimu | the teacher | n
    الفَصْلَ | l-faṣla | the classroom | n
    وَسَأَلَ | wa-saʾala | and he asked | v
    كُلَّ | kulla | every, each | c
    طَالِبٍ: | ṭālibin | student | n
    مَاذَا | mādhā | what | c
    تُرِيدُ | turīdu | you want (m.) | v
    أَنْ | an | to, that | c
    تَكُونَ؟ | takūn | you be, become (m.) | v`),
  line("careers-ahmad", "Ahmad said: “I want to be a lawyer.”", `
    ${said("أَحْمَدُ", "aḥmadu", "Ahmad")}
    ${I_WANT}
    مُحَامِيًا. | muḥāmiyan | a lawyer | n`),
  line("careers-ahmad-why", "The teacher said: “Why do you want to be a lawyer?”", `
    ${TEACHER}
    ${WHY_WANT}
    مُحَامِيًا؟ | muḥāmiyan | a lawyer | n`),
  line("careers-ahmad-because", "Ahmad said: “Because the lawyer defends what is right.”", `
    ${said("أَحْمَدُ", "aḥmadu", "Ahmad")}
    ${LAWYER_WHY}`),
  line("careers-khalid", "And Khalid said: “I want to be a journalist.”", `
    ${said("خَالِدٌ", "khālidun", "Khalid", true)}
    ${I_WANT}
    صَحَفِيًّا. | ṣaḥafiyyan | a journalist | n`),
  line("careers-khalid-why", "The teacher said: “Why do you want to be a journalist?”", `
    ${TEACHER}
    ${WHY_WANT}
    صَحَفِيًّا؟ | ṣaḥafiyyan | a journalist | n`),
  line("careers-khalid-because", "Khalid said: “Because the journalist publishes the facts.”", `
    ${said("خَالِدٌ", "khālidun", "Khalid")}
    ${JOURNALIST_WHY}`),
  line("careers-umar", "And ʿUmar said: “I want to be a doctor.”", `
    ${said("عُمَرُ", "ʿumaru", "ʿUmar", true)}
    ${I_WANT}
    طَبِيبًا. | ṭabīban | a doctor | n`),
  line("careers-umar-why", "The teacher said: “Why do you want to be a doctor?”", `
    ${TEACHER}
    ${WHY_WANT}
    طَبِيبًا؟ | ṭabīban | a doctor | n`),
  line("careers-umar-because", "ʿUmar said: “Because the doctor treats the sick.”", `
    ${said("عُمَرُ", "ʿumaru", "ʿUmar")}
    ${DOCTOR_WHY}`),
  line("careers-zayd", "And Zayd said: “I want to be a teacher in the school.”", `
    ${said("زَيْدٌ", "zaydun", "Zayd", true)}
    ${I_WANT}
    مُعَلِّمًا | muʿalliman | a teacher | n
    فِي | fī | in, at | c
    المَدْرَسَةِ. | l-madrasah | the school | n`),
  line("careers-zayd-why", "The teacher said: “Why do you want to be a teacher?”", `
    ${TEACHER}
    ${WHY_WANT}
    مُعَلِّمًا؟ | muʿalliman | a teacher | n`),
  line("careers-zayd-because", "Zayd said: “Because the teacher teaches the pupils reading, writing, arithmetic, history and geography.”", `
    ${said("زَيْدٌ", "zaydun", "Zayd")}
    ${TEACHER_WHY}`),
  line("careers-sabir", "And Sabir said: “I want to be an ustadh at the Rahmaniyyah school.”", `
    ${said("صَابِرٌ", "ṣābirun", "Sabir", true)}
    ${I_WANT}
    أُسْتَاذًا | ustādhan | a teacher, professor | n
    ${RAHMANIYYAH}
    الرَّحْمَانِيَّةِ. | r-raḥmāniyyah | Rahmaniyyah (the school’s name) | a`),
  line("careers-sabir-why", "The teacher said: “Why do you want to be an ustadh at the Rahmaniyyah school?”", `
    ${TEACHER}
    ${WHY_WANT}
    أُسْتَاذًا | ustādhan | a teacher, professor | n
    ${RAHMANIYYAH}
    الرَّحْمَانِيَّةِ؟ | r-raḥmāniyyah | Rahmaniyyah (the school’s name) | a`),
  line("careers-sabir-because", "Sabir said: “Because the ustadh of the Rahmaniyyah school teaches the students literature, the Arabic language and Islamic culture.”", `
    ${said("صَابِرٌ", "ṣābirun", "Sabir")}
    ${USTADH_WHY}`),
  line("careers-bukhari", "And Bukhari said: “I want to be a teacher of Qur’an memorisation.”", `
    ${said("بُخَارِي", "bukhārī", "Bukhari", true)}
    ${I_WANT}
    مُحَفِّظًا | muḥaffiẓan | one who helps others memorise | n
    ${QURAN(".")}`),
  line("careers-bukhari-why", "The teacher said: “Why do you want to be a teacher of Qur’an memorisation?”", `
    ${TEACHER}
    ${WHY_WANT}
    مُحَفِّظًا | muḥaffiẓan | one who helps others memorise | n
    ${QURAN("؟")}`),
  line("careers-bukhari-because", "Bukhari said: “Because the Prophet, may Allah’s blessings and peace be upon him, said: ‘The best of you is the one who learns the Qur’an and teaches it.’”", `
    ${said("بُخَارِي", "bukhārī", "Bukhari")}
    ${QURAN_WHY}`),
];

const why = (
  id: string,
  sentenceId: string,
  name: string,
  english: string,
  answerEnglish: string,
  job: string,
  answer: string,
): LevelTwoReadingQuestion => ({
  id: `careers-q-${id}`,
  sentenceId,
  question: line(`careers-q-${id}-question`, english, `
    لِمَاذَا | li-mādhā | why | c
    يُرِيدُ | yurīdu | he wants | v
    ${name}
    أَنْ | an | to, that | c
    يَكُونَ | yakūna | he be, become | v
    ${job}`),
  answer: line(`careers-q-${id}-answer`, answerEnglish, answer),
});

const QUESTIONS: readonly LevelTwoReadingQuestion[] = [
  {
    id: "careers-q-ask",
    sentenceId: "careers-ask",
    question: line("careers-q-ask-question", "What is the teacher’s question to the students?", `
      مَا | mā | what (is) | c
      سُؤَالُ | suʾālu | the question (of) | n
      المُعَلِّمِ | l-muʿallimi | the teacher | n
      لِلطُّلَّابِ؟ | liṭ-ṭullāb | to the students | n`),
    answer: line("careers-q-ask-answer", "What do you want to be?", `
      مَاذَا | mādhā | what | c
      تُرِيدُ | turīdu | you want (m.) | v
      أَنْ | an | to, that | c
      تَكُونَ؟ | takūn | you be, become (m.) | v`),
  },
  why("ahmad", "careers-ahmad-because", "أَحْمَدُ | aḥmadu | Ahmad | n", "Why does Ahmad want to be a lawyer?", "Because the lawyer defends what is right.", "مُحَامِيًا؟ | muḥāmiyan | a lawyer | n", LAWYER_WHY),
  why("khalid", "careers-khalid-because", "خَالِدٌ | khālidun | Khalid | n", "Why does Khalid want to be a journalist?", "Because the journalist publishes the facts.", "صَحَفِيًّا؟ | ṣaḥafiyyan | a journalist | n", JOURNALIST_WHY),
  why("umar", "careers-umar-because", "عُمَرُ | ʿumaru | ʿUmar | n", "Why does ʿUmar want to be a doctor?", "Because the doctor treats the sick.", "طَبِيبًا؟ | ṭabīban | a doctor | n", DOCTOR_WHY),
  why("zayd", "careers-zayd-because", "زَيْدٌ | zaydun | Zayd | n", "Why does Zayd want to be a teacher?", "Because the teacher teaches the pupils reading, writing, arithmetic, history and geography.", "مُعَلِّمًا؟ | muʿalliman | a teacher | n", TEACHER_WHY),
  why("sabir", "careers-sabir-because", "صَابِرٌ | ṣābirun | Sabir | n", "Why does Sabir want to be an ustadh at the Rahmaniyyah school?", "Because the ustadh of the Rahmaniyyah school teaches the students literature, the Arabic language and Islamic culture.", `أُسْتَاذًا | ustādhan | a teacher, professor | n
    ${RAHMANIYYAH}
    الرَّحْمَانِيَّةِ؟ | r-raḥmāniyyah | Rahmaniyyah (the school’s name) | a`, USTADH_WHY),
  why("bukhari", "careers-bukhari-because", "بُخَارِي | bukhārī | Bukhari | n", "Why does Bukhari want to be a teacher of Qur’an memorisation?", "Because the Prophet, may Allah’s blessings and peace be upon him, said: “The best of you is the one who learns the Qur’an and teaches it.”", `مُحَفِّظًا | muḥaffiẓan | one who helps others memorise | n
    ${QURAN("؟")}`, QURAN_WHY),
];

export const LEVEL_TWO_CAREERS_DIALOGUE: LevelTwoReading = {
  slug: "what-do-you-want-to-be",
  title: "What do you want to be?",
  shortTitle: "What do you want to be?",
  titleArabic: "مَاذَا تُرِيدُ أَنْ تَكُونَ؟",
  source: "Class dialogue and questions from Lesson 21 (Ustadh Abdulrahman Hassan)",
  reviewStatus: "normalised",
  instruction: line("careers-instruction", "Read the dialogue and answer the following questions.", `
    اِقْرَأِ | iqraʾi | read! | v
    الحِوَارَ | l-ḥiwāra | the dialogue | n
    وَأَجِبْ | wa-ajib | and answer! | v
    عَنِ | ʿani | (about) | c
    الأَسْئِلَةِ | l-asʾilati | the questions | n
    الآتِيَةِ: | l-ātiyah | the following | a`),
  sentences: DIALOGUE,
  english: DIALOGUE.map((sentence) => sentence.english).join(" "),
  questionsHeading: line("careers-questions-heading", "The exercises", "التَّدْرِيبَاتُ | at-tadrībāt | the exercises | n"),
  questions: QUESTIONS,
  notes: [
    "لِمَاذَا (why) is answered with لِأَنَّ (because). The noun after لِأَنَّ takes fatḥah: لِأَنَّ الطَّبِيبَ.",
    "Bukhari’s answer quotes a hadith, not a verse of the Qur’an. It is in Sahih al-Bukhari, narrated by ʿUthmān ibn ʿAffān.",
  ],
};
