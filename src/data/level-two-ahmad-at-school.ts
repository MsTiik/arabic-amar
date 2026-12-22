import type { LevelTwoReading, LevelTwoReadingQuestion, LevelTwoReadingSentence } from "@/data/level-two-lessons";
import { readingLine as line } from "@/data/reading-lines";

/**
 * Ahmad at school: the reading passage and ten questions of Lesson 19. The
 * board gives no answers; the model answers reuse the passage's wording.
 */
const AHMAD = "أَحْمَدُ | aḥmadu | Ahmad | n";
const IN = "فِي | fī | in, at | c";
const TEXT: readonly LevelTwoReadingSentence[] = [
  line("ahmad-student", "Ahmad is a Pakistani student who learns Arabic at the Rahmaniyyah school in Dubai.", `
    ${AHMAD}
    طَالِبٌ | ṭālibun | a student | n
    بَاكِسْتَانِيٌّ | bākistāniyyun | Pakistani | a
    يَتَعَلَّمُ | yataʿallamu | he learns | v
    اللُّغَةَ | l-lughata | the language | n
    العَرَبِيَّةَ | l-ʿarabiyyata | Arabic | a
    ${IN}
    المَدْرَسَةِ | l-madrasati | the school | n
    الرَّحْمَانِيَّةِ | r-raḥmāniyyati | Rahmaniyyah (the school’s name) | a
    بِدُبَيّ. | bi-dubayy | in Dubai | n`),
  line("ahmad-bag", "Ahmad takes the bag, goes to the school and enters the classroom.", `
    يَأْخُذُ | yaʾkhudhu | he takes | v
    ${AHMAD}
    الحَقِيبَةَ، | l-ḥaqībata | the bag | n
    وَيَذْهَبُ | wa-yadhhabu | and he goes | v
    إِلَى | ilā | to | c
    المَدْرَسَةِ | l-madrasati | the school | n
    وَيَدْخُلُ | wa-yadkhulu | and he enters | v
    الفَصْلَ. | l-faṣl | the classroom | n`),
  line("ahmad-sits", "Ahmad sits in the classroom, opens the book and listens to the teacher.", `
    يَجْلِسُ | yajlisu | he sits | v
    ${AHMAD}
    ${IN}
    الفَصْلِ، | l-faṣli | the classroom | n
    وَيَفْتَحُ | wa-yaftaḥu | and he opens | v
    الكِتَابَ | l-kitāba | the book | n
    وَيَسْمَعُ | wa-yasmaʿu | and he hears, listens to | v
    المُدَرِّسَ. | l-mudarris | the teacher | n`),
  line("ahmad-answers", "The teacher explains the lesson and asks the students, and Ahmad answers the question.", `
    المُدَرِّسُ | al-mudarrisu | the teacher | n
    يَشْرَحُ | yashraḥu | he explains | v
    الدَّرْسَ، | d-darsa | the lesson | n
    وَيَسْأَلُ | wa-yasʾalu | and he asks | v
    الطُّلَّابَ، | ṭ-ṭullāba | the students | n
    وَأَحْمَدُ | wa-aḥmadu | and Ahmad | n
    يُجِيبُ | yujību | he answers | v
    عَنِ | ʿani | (answers) to, about | c
    السُّؤَالِ. | s-suʾāl | the question | n`),
  line("ahmad-lecture", "The teacher presents the lecture to the students, and the students watch the lecture.", `
    يَعْرِضُ | yaʿriḍu | he presents, shows | v
    المُدَرِّسُ | l-mudarrisu | the teacher | n
    المُحَاضَرَةَ | l-muḥāḍarata | the lecture | n
    عَلَى | ʿalā | to, on | c
    الطُّلَّابِ، | ṭ-ṭullābi | the students | n
    وَيُشَاهِدُ | wa-yushāhidu | and he watches (here: they watch) | v
    الطُّلَّابُ | ṭ-ṭullābu | the students | n
    المُحَاضَرَةَ. | l-muḥāḍarah | the lecture | n`),
  line("ahmad-classroom", "In the classroom there are a board, a clock and a picture on the wall, and a computer on the desk.", `
    ${IN}
    الفَصْلِ | l-faṣli | the classroom | n
    سَبُّورَةٌ | sabbūratun | a board | n
    وَسَاعَةٌ | wa-sāʿatun | and a clock | n
    وَلَوْحَةٌ | wa-lawḥatun | and a picture, poster | n
    عَلَى | ʿalā | on | c
    الحَائِطِ، | l-ḥāʾiṭi | the wall | n
    وَحَاسُوبٌ | wa-ḥāsūbun | and a computer | n
    فَوْقَ | fawqa | on top of, above | c
    المَكْتَبِ. | l-maktab | the desk | n`),
  line("ahmad-explains", "The teacher stands in front of the board and explains the lesson to the students.", `
    يَقِفُ | yaqifu | he stands | v
    المُدَرِّسُ | l-mudarrisu | the teacher | n
    أَمَامَ | amāma | in front of | c
    السَّبُّورَةِ | s-sabbūrati | the board | n
    وَيَشْرَحُ | wa-yashraḥu | and he explains | v
    الدَّرْسَ | d-darsa | the lesson | n
    لِلطُّلَّابِ. | liṭ-ṭullāb | to the students | n`),
  line("ahmad-homework", "The students understand the lesson, the teacher leaves the classroom, and Ahmad sits writing the homework in the classroom.", `
    يَفْهَمُ | yafhamu | he understands (here: they understand) | v
    الطُّلَّابُ | ṭ-ṭullābu | the students | n
    الدَّرْسَ، | d-darsa | the lesson | n
    وَيَخْرُجُ | wa-yakhruju | and he goes out | v
    المُدَرِّسُ | l-mudarrisu | the teacher | n
    مِنَ | mina | from | c
    الفَصْلِ، | l-faṣli | the classroom | n
    وَيَجْلِسُ | wa-yajlisu | and he sits | v
    ${AHMAD}
    يَكْتُبُ | yaktubu | he writes | v
    الوَاجِبَ | l-wājiba | the homework | n
    ${IN}
    الفَصْلِ. | l-faṣl | the classroom | n`),
];

const ask = (
  id: string,
  sentenceId: string | undefined,
  english: string,
  question: string,
  answerEnglish: string,
  answer: string,
): LevelTwoReadingQuestion => ({
  id: `ahmad-q-${id}`,
  ...(sentenceId ? { sentenceId } : {}),
  question: line(`ahmad-q-${id}-question`, english, question),
  answer: line(`ahmad-q-${id}-answer`, answerEnglish, answer),
});

const LEARNS = "يَتَعَلَّمُ | yataʿallamu | he learns | v";
const TEACHER = "المُدَرِّسُ | l-mudarrisu | the teacher | n";
const LECTURE_END = "المُحَاضَرَةَ. | l-muḥāḍarah | the lecture | n";

const QUESTIONS: readonly LevelTwoReadingQuestion[] = [
  ask("from", "ahmad-student", "Where is Ahmad from?", `
    مِنْ | min | from | c
    أَيْنَ | ayna | where | c
    أَحْمَدُ؟ | aḥmad | Ahmad | n`, "Ahmad is from Pakistan.", `
    ${AHMAD}
    مِنْ | min | from | c
    بَاكِسْتَانَ. | bākistān | Pakistan | n`),
  ask("learns", "ahmad-student", "What does Ahmad learn?", `
    مَاذَا | mādhā | what | c
    ${LEARNS}
    أَحْمَدُ؟ | aḥmad | Ahmad | n`, "Ahmad learns the Arabic language.", `
    ${LEARNS}
    ${AHMAD}
    اللُّغَةَ | l-lughata | the language | n
    العَرَبِيَّةَ. | l-ʿarabiyyah | Arabic | a`),
  ask("where", "ahmad-student", "Where does Ahmad learn?", `
    أَيْنَ | ayna | where | c
    ${LEARNS}
    أَحْمَدُ؟ | aḥmad | Ahmad | n`, "He learns at the Rahmaniyyah school.", `
    ${LEARNS}
    ${IN}
    المَدْرَسَةِ | l-madrasati | the school | n
    الرَّحْمَانِيَّةِ. | r-raḥmāniyyah | Rahmaniyyah (the school’s name) | a`),
  ask("school", "ahmad-student", "Where is the Rahmaniyyah school?", `
    أَيْنَ | ayna | where | c
    المَدْرَسَةُ | l-madrasatu | the school | n
    الرَّحْمَانِيَّةُ؟ | r-raḥmāniyyah | Rahmaniyyah (the school’s name) | a`, "The Rahmaniyyah school is in Dubai.", `
    المَدْرَسَةُ | al-madrasatu | the school | n
    الرَّحْمَانِيَّةُ | r-raḥmāniyyatu | Rahmaniyyah (the school’s name) | a
    ${IN}
    دُبَيّ. | dubayy | Dubai | n`),
  ask("continent", undefined, "In which continent are the Emirates?", `
    ${IN}
    أَيِّ | ayyi | which | c
    قَارَّةٍ | qārratin | continent | n
    الإِمَارَاتُ؟ | l-imārāt | the Emirates | n`, "The Emirates are in the continent of Asia.", `
    الإِمَارَاتُ | al-imārātu | the Emirates | n
    ${IN}
    قَارَّةِ | qārrati | the continent (of) | n
    آسِيَا. | āsiyā | Asia | n`),
  ask("goes", "ahmad-bag", "Where does Ahmad go?", `
    إِلَى | ilā | to | c
    أَيْنَ | ayna | where | c
    يَذْهَبُ | yadhhabu | he goes | v
    أَحْمَدُ؟ | aḥmad | Ahmad | n`, "Ahmad goes to the school.", `
    يَذْهَبُ | yadhhabu | he goes | v
    ${AHMAD}
    إِلَى | ilā | to | c
    المَدْرَسَةِ. | l-madrasah | the school | n`),
  ask("who", "ahmad-answers", "Who explains the lesson?", `
    مَنْ | man | who | c
    يَشْرَحُ | yashraḥu | he explains | v
    الدَّرْسَ؟ | d-dars | the lesson | n`, "The teacher explains the lesson.", `
    المُدَرِّسُ | al-mudarrisu | the teacher | n
    يَشْرَحُ | yashraḥu | he explains | v
    الدَّرْسَ. | d-dars | the lesson | n`),
  ask("explains-where", "ahmad-explains", "Where does the teacher explain the lesson?", `
    أَيْنَ | ayna | where | c
    يَشْرَحُ | yashraḥu | he explains | v
    ${TEACHER}
    الدَّرْسَ؟ | d-dars | the lesson | n`, "The teacher explains the lesson in the classroom, in front of the board.", `
    يَشْرَحُ | yashraḥu | he explains | v
    ${TEACHER}
    الدَّرْسَ | d-darsa | the lesson | n
    ${IN}
    الفَصْلِ | l-faṣli | the classroom | n
    أَمَامَ | amāma | in front of | c
    السَّبُّورَةِ. | s-sabbūrah | the board | n`),
  ask("shows", "ahmad-lecture", "What does the teacher present to the students?", `
    مَاذَا | mādhā | what | c
    يَعْرِضُ | yaʿriḍu | he presents, shows | v
    ${TEACHER}
    عَلَى | ʿalā | to, on | c
    الطُّلَّابِ؟ | ṭ-ṭullāb | the students | n`, "The teacher presents the lecture.", `
    يَعْرِضُ | yaʿriḍu | he presents, shows | v
    ${TEACHER}
    ${LECTURE_END}`),
  ask("watch", "ahmad-lecture", "What do the students watch?", `
    مَاذَا | mādhā | what | c
    يُشَاهِدُ | yushāhidu | he watches (here: they watch) | v
    الطُّلَّابُ؟ | ṭ-ṭullāb | the students | n`, "The students watch the lecture.", `
    يُشَاهِدُ | yushāhidu | he watches (here: they watch) | v
    الطُّلَّابُ | ṭ-ṭullābu | the students | n
    ${LECTURE_END}`),
];

export const LEVEL_TWO_AHMAD_AT_SCHOOL: LevelTwoReading = {
  slug: "ahmad-at-school",
  title: "Ahmad at school",
  shortTitle: "Ahmad at school",
  titleArabic: "أَحْمَدُ فِي المَدْرَسَةِ",
  source: "Reading passage and questions from Lesson 19 (Ustadh Abdulrahman Hassan); the model answers reuse the passage’s wording",
  reviewStatus: "normalised",
  instruction: line("ahmad-instruction", "Read and answer.", `
    اِقْرَأْ | iqraʾ | read! | v
    وَأَجِبْ. | wa-ajib | and answer! | v`),
  sentences: TEXT,
  english: TEXT.map((sentence) => sentence.english).join(" "),
  questionsHeading: line("ahmad-questions-heading", "Answer the questions.", `
    أَجِبْ | ajib | answer! | v
    عَنِ | ʿani | (about) | c
    الأَسْئِلَةِ. | l-asʾilah | the questions | n`),
  questions: QUESTIONS,
  notes: [
    "When the verb comes before its subject it stays singular: يَفْهَمُ الطُّلَّابُ, “the students understand”.",
    "“Answer” takes عَنْ: يُجِيبُ عَنِ السُّؤَالِ. You will also hear عَلَى, which is common today.",
  ],
};
