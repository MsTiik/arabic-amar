import type { LevelTwoLessonNotes, NoteItem, PracticeQuestion } from "@/data/level-two-lesson-notes";
import { noteItems as items, noteRows as rows } from "@/data/note-rows";

const n = (arabic: string, transliteration: string, english: string): NoteItem => ({ arabic, transliteration, english });

const q = (
  id: string,
  ask: string,
  options: string,
  answer: string,
  why: string,
  extra: { stem?: string; result?: NoteItem } = {},
): PracticeQuestion => ({ id, ask, options: items(options), answer, why, ...extra });

export const LEVEL_TWO_VERBS_PRONOUNS_COMMANDS: LevelTwoLessonNotes = {
  slug: "verbs-pronouns-and-commands",
  lesson: 25,
  title: "Verbs, pronouns and commands",
  shortTitle: "Verbs, pronouns and commands",
  titleArabic: "الأَفْعَالُ وَالضَّمَائِرُ وَالأَمْرُ",
  description:
    "From Lesson 19, the three revision classes and Lessons 25 to 26: one, two and many; every pronoun with its past and present verb; what happens to weak letters; and how to give a command to a man, a woman or a group, with 34 verbs. Starts with a short reading, “Ahmad at school”.",
  source: "Lesson 19, Revision parts 1 to 3 and Lessons 25 to 27 class boards, Ustadh Abdulrahman Hassan; missing forms supplied from standard usage",
  reviewStatus: "normalised",
  sections: [
    {
      id: "ahmad-at-school",
      label: "Ahmad at school",
      part: 1,
      title: "Reading: Ahmad at school",
      heading: n("اِقْرَأْ وَأَجِبْ", "iqraʾ wa-ajib", "read and answer"),
      intro: "A day in class, with sixteen present-tense verbs. Tap any word for its meaning, then answer the questions.",
      blocks: [{ kind: "reading", id: "ahmad-reading", slug: "ahmad-at-school" }],
    },
    {
      id: "one-two-many",
      label: "One, two, many",
      part: 1,
      title: "One, two, many",
      heading: n("المُفْرَدُ وَالمُثَنَّى وَالجَمْعُ", "al-mufradu wal-muthannā wal-jamʿ", "the singular, the dual and the plural"),
      intro: "For two of something add ـَانِ. A final ة opens into ت first: لَوْحَة, لَوْحَتَانِ. Plurals have to be learnt with each word.",
      blocks: [
        {
          kind: "table",
          id: "classroom-numbers",
          layout: "table",
          columns: ["One", "Two", "Three or more"],
          rows: rows(`
            قَلَم | qalam | pen || قَلَمَانِ | qalamāni | two pens || أَقْلَام | aqlām | pens
            كِتَاب | kitāb | book || كِتَابَانِ | kitābāni | two books || كُتُب | kutub | books
            دَفْتَر | daftar | notebook || دَفْتَرَانِ | daftarāni | two notebooks || دَفَاتِر | dafātir | notebooks
            دَرْس | dars | lesson || دَرْسَانِ | darsāni | two lessons || دُرُوس | durūs | lessons
            طَالِب | ṭālib | student || طَالِبَانِ | ṭālibāni | two students || طُلَّاب | ṭullāb | students
            طَالِبَة | ṭālibah | student (f.) || طَالِبَتَانِ | ṭālibatāni | two students (f.) || طَالِبَات | ṭālibāt | students (f.)
            مُدَرِّس | mudarris | teacher || مُدَرِّسَانِ | mudarrisāni | two teachers || مُدَرِّسُونَ | mudarrisūn | teachers
            حَقِيبَة | ḥaqībah | bag || حَقِيبَتَانِ | ḥaqībatāni | two bags || حَقَائِب | ḥaqāʾib | bags
            سَبُّورَة | sabbūrah | board || سَبُّورَتَانِ | sabbūratāni | two boards || سَبُّورَات | sabbūrāt | boards
            مِسْطَرَة | misṭarah | ruler || مِسْطَرَتَانِ | misṭaratāni | two rulers || مَسَاطِر | masāṭir | rulers
            مَسَّاحَة | massāḥah | board eraser || مَسَّاحَتَانِ | massāḥatāni | two erasers || مَسَّاحَات | massāḥāt | erasers
            لَوْحَة | lawḥah | picture, poster || لَوْحَتَانِ | lawḥatāni | two pictures || لَوْحَات | lawḥāt | pictures
            خَرِيطَة | kharīṭah | map || خَرِيطَتَانِ | kharīṭatāni | two maps || خَرَائِط | kharāʾiṭ | maps
            مَقْعَد | maqʿad | seat || مَقْعَدَانِ | maqʿadāni | two seats || مَقَاعِد | maqāʿid | seats
            كُرْسِيّ | kursiyy | chair || كُرْسِيَّانِ | kursiyyāni | two chairs || كَرَاسِيّ | karāsiyy | chairs
            مَكْتَب | maktab | desk, office || مَكْتَبَانِ | maktabāni | two desks || مَكَاتِب | makātib | desks
            مَكْتَبَة | maktabah | library, bookshop || مَكْتَبَتَانِ | maktabatāni | two libraries || مَكْتَبَات | maktabāt | libraries
            مِرْوَحَة | mirwaḥah | fan || مِرْوَحَتَانِ | mirwaḥatāni | two fans || مَرَاوِح | marāwiḥ | fans
            مِصْبَاح | miṣbāḥ | lamp || مِصْبَاحَانِ | miṣbāḥāni | two lamps || مَصَابِيح | maṣābīḥ | lamps
            بَاب | bāb | door || بَابَانِ | bābāni | two doors || أَبْوَاب | abwāb | doors
            نَافِذَة | nāfidhah | window || نَافِذَتَانِ | nāfidhatāni | two windows || نَوَافِذ | nawāfidh | windows
            سَاعَة | sāʿah | clock, hour || سَاعَتَانِ | sāʿatāni | two clocks || سَاعَات | sāʿāt | clocks
            فَصْل | faṣl | classroom || فَصْلَانِ | faṣlāni | two classrooms || فُصُول | fuṣūl | classrooms
            مُحَاضَرَة | muḥāḍarah | lecture || مُحَاضَرَتَانِ | muḥāḍaratāni | two lectures || مُحَاضَرَات | muḥāḍarāt | lectures
            رَجُل | rajul | man || رَجُلَانِ | rajulāni | two men || رِجَال | rijāl | men
            اِمْرَأَة | imraʾah | woman || اِمْرَأَتَانِ | imraʾatāni | two women || نِسَاء | nisāʾ | women
            أَسَد | asad | lion || أَسَدَانِ | asadāni | two lions || أُسُود / أُسْد | usūd / usd | lions`),
        },
        {
          kind: "table",
          id: "plural-kinds",
          title: "Three kinds of plural",
          columns: ["Kind", "How it is made", "Example"],
          rows: rows(`
            جَمْعُ مُذَكَّرٍ سَالِمٌ | jamʿu mudhakkarin sālim | sound masculine plural || Add ـُونَ || مُسْلِم / مُسْلِمُونَ | muslim / muslimūn | Muslim / Muslims
            جَمْعُ مُؤَنَّثٍ سَالِمٌ | jamʿu muʾannathin sālim | sound feminine plural || ة becomes ـَات || طَالِبَة / طَالِبَات | ṭālibah / ṭālibāt | student (f.) / students (f.)
            جَمْعُ تَكْسِيرٍ | jamʿu taksīr | broken plural || The word changes inside || رَجُل / رِجَال | rajul / rijāl | man / men`),
        },
        {
          kind: "bullets",
          id: "one-two-many-notes",
          items: [
            "حَقِيبَة، خَرِيطَة، مِسْطَرَة and نَافِذَة have broken plurals even though they end in ة: حَقَائِب، خَرَائِط، مَسَاطِر، نَوَافِذ.",
            "مَسَّاحَة with a shaddah is a board eraser. Without it, مِسَاحَة means an area or space.",
            "Most feminine words end in ة, but not all: الشَّمْس (the sun) and حَامِل (pregnant) are feminine with no ة.",
          ],
        },
        {
          kind: "practice",
          id: "dual-practice",
          title: "Give the dual and the plural",
          questions: [
            q("dual-lawha", "Two pictures. What is the dual of لَوْحَة?", `
              لَوْحَانِ | lawḥāni | ✗ this is two of لَوْح (a board, tablet)
              لَوْحَتَانِ | lawḥatāni | two pictures
              لَوْحَات | lawḥāt | ✗ this is three or more`, "لَوْحَتَانِ", "ة opens into ت, then ـَانِ is added."),
            q("dual-kursi", "Two chairs. What is the dual of كُرْسِيّ?", `
              كُرْسِيَّانِ | kursiyyāni | two chairs
              كَرَاسِيّ | karāsiyy | ✗ this is three or more
              كُرْسِيّ | kursiyy | ✗ this is one chair`, "كُرْسِيَّانِ", "Keep the doubled ي and add ـَانِ."),
            q("plural-haqiba", "What is the plural of حَقِيبَة?", `
              حَقِيبَتَانِ | ḥaqībatāni | ✗ this is two bags
              حَقَائِب | ḥaqāʾib | bags
              حَقِيبَة | ḥaqībah | ✗ this is one bag`, "حَقَائِب", "حَقِيبَة، حَقَائِب follows the same pattern as خَرِيطَة، خَرَائِط."),
          ],
        },
      ],
    },
    {
      id: "pronouns",
      label: "The pronouns",
      part: 1,
      title: "The pronouns: present and absent",
      heading: n("حَاضِرٌ وَغَائِبٌ", "ḥāḍirun wa-ghāʾib", "present and absent"),
      intro: "حَاضِر (present) is someone in the conversation: I, we, you. غَائِب (absent) is someone being talked about: he, she, they.",
      blocks: [
        {
          kind: "table",
          id: "present-pronouns",
          title: "Present: I, we and you",
          columns: ["Pronoun", "Who it is"],
          rows: rows(`
            أَنَا | anā | I || One person speaking
            نَحْنُ | naḥnu | we || Two or more speaking
            أَنْتَ | anta | you (m.) || One man
            أَنْتِ | anti | you (f.) || One woman
            أَنْتُمَا | antumā | you two || Two people, men or women
            أَنْتُمْ | antum | you (plural) || A group of men, or a mixed group
            أَنْتُنَّ | antunna | you (f. plural) || A group of women only`),
        },
        {
          kind: "table",
          id: "absent-pronouns",
          title: "Absent: he, she and they",
          columns: ["Pronoun", "Who it is"],
          rows: rows(`
            هُوَ | huwa | he || One man
            هِيَ | hiya | she || One woman
            هُمَا | humā | they two || Two people, men or women
            هُمْ | hum | they || A group of men, or a mixed group
            هُنَّ | hunna | they (f. plural) || A group of women only`),
        },
      ],
    },
    {
      id: "past-and-present",
      label: "Past and present",
      part: 1,
      title: "The verb with every pronoun",
      heading: n("المَاضِي وَالمُضَارِعُ", "al-māḍī wal-muḍāriʿ", "the past and the present"),
      intro: "The past changes at the end. The present changes at the start, with one of the four letters أ ن ي ت (the class memory word is anayt), and sometimes at the end too.",
      blocks: [
        {
          kind: "table",
          id: "faala-table",
          title: "The model verb: فَعَلَ (to do)",
          columns: ["Pronoun", "Past", "Present"],
          rowHeader: true,
          layout: "table",
          rows: rows(`
            أَنَا || فَعَلْتُ | faʿaltu | I did || أَفْعَلُ | afʿalu | I do
            نَحْنُ || فَعَلْنَا | faʿalnā | we did || نَفْعَلُ | nafʿalu | we do
            أَنْتَ || فَعَلْتَ | faʿalta | you did (m.) || تَفْعَلُ | tafʿalu | you do (m.)
            أَنْتِ || فَعَلْتِ | faʿalti | you did (f.) || تَفْعَلِينَ | tafʿalīna | you do (f.)
            أَنْتُمَا || فَعَلْتُمَا | faʿaltumā | you two did || تَفْعَلَانِ | tafʿalāni | you two do
            أَنْتُمْ || فَعَلْتُمْ | faʿaltum | you (plural) did || تَفْعَلُونَ | tafʿalūna | you (plural) do
            أَنْتُنَّ || فَعَلْتُنَّ | faʿaltunna | you (f. plural) did || تَفْعَلْنَ | tafʿalna | you (f. plural) do
            هُوَ || فَعَلَ | faʿala | he did || يَفْعَلُ | yafʿalu | he does
            هِيَ || فَعَلَتْ | faʿalat | she did || تَفْعَلُ | tafʿalu | she does
            هُمَا (m.) || فَعَلَا | faʿalā | they two did (m.) || يَفْعَلَانِ | yafʿalāni | they two do (m.)
            هُمَا (f.) || فَعَلَتَا | faʿalatā | they two did (f.) || تَفْعَلَانِ | tafʿalāni | they two do (f.)
            هُمْ || فَعَلُوا | faʿalū | they did || يَفْعَلُونَ | yafʿalūna | they do
            هُنَّ || فَعَلْنَ | faʿalna | they did (f. plural) || يَفْعَلْنَ | yafʿalna | they do (f. plural)`),
        },
        {
          kind: "bullets",
          id: "past-present-notes",
          items: [
            "Look for the pronoun inside the verb: أَنْتُمَا and فَعَلْتُمَا, أَنْتُمْ and فَعَلْتُمْ, أَنْتُنَّ and فَعَلْتُنَّ.",
            "ـَا or ـَانِ means two, ـُوا or ـُونَ means a group, and ـْنَ means a group of women.",
            "فَعَلُوا is written with a silent ا after the و.",
            "The present also covers the future. Add سَـ or سَوْفَ to make it clear: سَأَفْعَلُ (I will do), سَوْفَ أَفْعَلُ.",
            "The past has three patterns, told apart by the middle vowel: فَعَلَ (كَتَبَ), فَعِلَ (حَفِظَ), فَعُلَ (كَرُمَ).",
          ],
        },
        {
          kind: "table",
          id: "masaha-table",
          title: "Try it with two more verbs",
          columns: ["Pronoun", "مَسَحَ (to wipe), past", "قَرَأَ (to read), present"],
          rowHeader: true,
          layout: "table",
          rows: rows(`
            أَنَا || مَسَحْتُ | masaḥtu | I wiped || أَقْرَأُ | aqraʾu | I read
            أَنْتَ || مَسَحْتَ | masaḥta | you wiped (m.) || تَقْرَأُ | taqraʾu | you read (m.)
            أَنْتِ || مَسَحْتِ | masaḥti | you wiped (f.) || تَقْرَئِينَ | taqraʾīna | you read (f.)
            أَنْتُمَا || مَسَحْتُمَا | masaḥtumā | you two wiped || تَقْرَآنِ | taqraʾāni | you two read
            أَنْتُمْ || مَسَحْتُمْ | masaḥtum | you (plural) wiped || تَقْرَؤُونَ | taqraʾūna | you (plural) read
            هُوَ || مَسَحَ | masaḥa | he wiped || يَقْرَأُ | yaqraʾu | he reads
            هِيَ || مَسَحَتْ | masaḥat | she wiped || تَقْرَأُ | taqraʾu | she reads
            هُمَا (m.) || مَسَحَا | masaḥā | they two wiped (m.) || يَقْرَآنِ | yaqraʾāni | they two read (m.)
            هُنَّ || مَسَحْنَ | masaḥna | they wiped (f. plural) || يَقْرَأْنَ | yaqraʾna | they read (f. plural)`),
        },
        {
          kind: "practice",
          id: "present-practice",
          title: "Put the verb in the present",
          intro: "The past verb is given. Choose the present that fits the person.",
          questions: [
            q("pres-plays", "لَعِبَ (he played)", `
              تَلْعَبُ | talʿabu | ✗ this is for “she”
              يَلْعَبُ | yalʿabu | he plays
              يَلْعَبُونَ | yalʿabūna | ✗ this is for a group`, "يَلْعَبُ", "أَحْمَدُ is one man: يَـ.", {
              stem: "أَحْمَدُ ___ كُرَةَ القَدَمِ.",
              result: n("أَحْمَدُ يَلْعَبُ كُرَةَ القَدَمِ.", "aḥmadu yalʿabu kurata l-qadam.", "Ahmad plays football."),
            }),
            q("pres-eats", "أَكَلَ (he ate)", `
              تَأْكُلُ | taʾkulu | she eats
              يَأْكُلُ | yaʾkulu | ✗ this is for “he”
              تَأْكُلِينَ | taʾkulīna | ✗ this is for “you” (f.)`, "تَأْكُلُ", "فَاطِمَةُ is a woman being talked about: تَـ.", {
              stem: "فَاطِمَةُ ___ الطَّعَامَ.",
              result: n("فَاطِمَةُ تَأْكُلُ الطَّعَامَ.", "fāṭimatu taʾkulu ṭ-ṭaʿām.", "Fatimah eats the food."),
            }),
            q("pres-travels", "سَافَرَ (he travelled)", `
              تُسَافِرِينَ | tusāfirīna | ✗ this is for “you” (f.)
              تُسَافِرُ | tusāfiru | she travels
              يُسَافِرُ | yusāfiru | ✗ this is for “he”`, "تُسَافِرُ", "سَافَرَ has four letters, so its present starts with ḍamma.", {
              stem: "هِيَ ___ إِلَى بَاكِسْتَانَ.",
              result: n("هِيَ تُسَافِرُ إِلَى بَاكِسْتَانَ.", "hiya tusāfiru ilā bākistān.", "She travels to Pakistan."),
            }),
            q("pres-read", "قَرَأَ (he read)", `
              يَقْرَأْنَ | yaqraʾna | they read (f. plural)
              يَقْرَؤُونَ | yaqraʾūna | ✗ this is for هُمْ
              تَقْرَأُ | taqraʾu | ✗ this is for one woman`, "يَقْرَأْنَ", "هُنَّ takes يَـ at the start and ـْنَ at the end.", {
              stem: "هُنَّ ___ القُرْآنَ.",
              result: n("هُنَّ يَقْرَأْنَ القُرْآنَ.", "hunna yaqraʾna l-qurʾān.", "They (women) read the Qur’an."),
            }),
            q("pres-walk", "مَشَى (he walked)", `
              يَمْشِيَانِ | yamshiyāni | ✗ this is for هُمَا
              تَمْشِيَانِ | tamshiyāni | you two walk
              تَمْشِي | tamshī | ✗ this is for one person`, "تَمْشِيَانِ", "أَنْتُمَا takes تَـ and ـَانِ, and the root letter ي shows again.", {
              stem: "أَنْتُمَا ___ إِلَى المَسْجِدِ.",
              result: n("أَنْتُمَا تَمْشِيَانِ إِلَى المَسْجِدِ.", "antumā tamshiyāni ilā l-masjid.", "You two walk to the mosque."),
            }),
          ],
        },
        {
          kind: "examples",
          id: "past-present-words",
          title: "Other words in this part",
          items: items(`
            كُرَةُ القَدَمِ | kuratu l-qadam | football
            شَمْس | shams | sun (f.)
            حَامِل / حَوَامِل | ḥāmil / ḥawāmil | pregnant / pregnant women
            سَوْفَ | sawfa | will (before a present verb)`),
        },
      ],
    },
    {
      id: "root-and-weak-letters",
      label: "Weak letters",
      part: 2,
      title: "Root letters and weak letters",
      heading: n("حُرُوفُ العِلَّةِ", "ḥurūfu l-ʿillah", "the weak letters"),
      intro: "Every root letter has a name taken from فَعَلَ. The letters و، ا، ي are weak: they change or drop when a verb changes form.",
      blocks: [
        {
          kind: "table",
          id: "root-positions",
          title: "The three root letters",
          columns: ["Name", "Which letter", "In حَسِبَ"],
          rows: rows(`
            فَاءُ الكَلِمَةِ | fāʾu l-kalimah | the fāʾ of the word || The first root letter || ح
            عَيْنُ الكَلِمَةِ | ʿaynu l-kalimah | the ʿayn of the word || The middle root letter || س
            لَامُ الكَلِمَةِ | lāmu l-kalimah | the lām of the word || The last root letter || ب`),
        },
        {
          kind: "table",
          id: "weak-past",
          title: "A weak middle letter in the past",
          columns: ["Pronoun", "نَامَ (to sleep)", "قَالَ (to say)", "بَاعَ (to sell)"],
          rowHeader: true,
          layout: "table",
          rows: rows(`
            هُوَ || نَامَ | nāma | he slept || قَالَ | qāla | he said || بَاعَ | bāʿa | he sold
            هِيَ || نَامَتْ | nāmat | she slept || قَالَتْ | qālat | she said || بَاعَتْ | bāʿat | she sold
            أَنَا || نِمْتُ | nimtu | I slept || قُلْتُ | qultu | I said || بِعْتُ | biʿtu | I sold
            أَنْتَ || نِمْتَ | nimta | you slept (m.) || قُلْتَ | qulta | you said (m.) || بِعْتَ | biʿta | you sold (m.)
            أَنْتِ || نِمْتِ | nimti | you slept (f.) || قُلْتِ | qulti | you said (f.) || بِعْتِ | biʿti | you sold (f.)`),
        },
        {
          kind: "bullets",
          id: "weak-notes",
          items: [
            "With هُوَ and هِيَ the ا stays. With أَنَا، أَنْتَ and أَنْتِ it drops, and the first letter takes ḍamma if the root has و (قُلْتُ, from يَقُولُ) or kasrah if it has ي (بِعْتُ, from يَبِيعُ). نَامَ is an exception: its root has و, but it takes kasrah, نِمْتُ.",
            "The verb يَأْخُذُ starts with a hamza, which is not a weak letter, but it drops in the command too: خُذْ.",
            "A hamza can sit on different letters: ؤ، أ، ئ. That is why تَقْرَأُ becomes تَقْرَئِينَ for “you” (f.).",
            "A shaddah is one letter said twice, first with sukūn, then with a vowel: the لّ in عَلَّمَ is لْ and then لَ.",
          ],
        },
        {
          kind: "practice",
          id: "weak-practice",
          title: "Which form is right?",
          questions: [
            q("weak-said", "I said. (from قَالَ)", `
              قَالَتْ | qālat | ✗ this is “she said”
              قُلْتُ | qultu | I said
              قِلْتُ | qiltu | ✗ this is “I took a nap”, from قَالَ، يَقِيلُ`, "قُلْتُ", "The ا drops before a letter with sukūn, and يَقُولُ gives the ḍamma."),
            q("weak-slept", "She slept. (from نَامَ)", `
              نَامَتْ | nāmat | she slept
              نَامَ | nāma | ✗ this is “he slept”
              نِمْتِ | nimti | ✗ this is “you slept” (f.)`, "نَامَتْ", "With هُوَ and هِيَ the ا stays."),
            q("weak-sold", "I sold. (from بَاعَ)", `
              بَاعَتْ | bāʿat | ✗ this is “she sold”
              بِعْتَ | biʿta | ✗ this is “you sold” (m.)
              بِعْتُ | biʿtu | I sold`, "بِعْتُ", "يَبِيعُ has ي, so the first letter takes kasrah."),
          ],
        },
      ],
    },
    {
      id: "commands",
      label: "Commands",
      part: 2,
      title: "Commands to a man, a woman and a group",
      heading: n("فِعْلُ الأَمْرِ", "fiʿlu l-amr", "the command verb"),
      intro: "Start from the present, take off the يَـ, and look at the next letter. If it has sukūn, add an ا to help you say it. If it already has a vowel, add nothing.",
      blocks: [
        {
          kind: "table",
          id: "command-model",
          title: "Who are you talking to?",
          columns: ["To", "Command", "Ending"],
          rowHeader: true,
          rows: rows(`
            أَنْتَ || اِفْعَلْ | ifʿal | do! (to a man) || Sukūn at the end
            أَنْتِ || اِفْعَلِي | ifʿalī | do! (to a woman) || Add ـِي
            أَنْتُمْ || اِفْعَلُوا | ifʿalū | do! (to a group) || Add ـُوا`),
        },
        {
          kind: "table",
          id: "command-vowel",
          title: "Which vowel does the ا take?",
          columns: ["Present", "Command", "Why"],
          rows: rows(`
            يَفْهَمُ | yafhamu | he understands || اِفْهَمْ | ifham | understand! || Middle vowel fatḥah: اِ
            يَجْلِسُ | yajlisu | he sits || اِجْلِسْ | ijlis | sit! || Middle vowel kasrah: اِ
            يَكْتُبُ | yaktubu | he writes || اُكْتُبْ | uktub | write! || Middle vowel ḍamma: اُ`),
        },
        {
          kind: "table",
          id: "command-verbs",
          title: "Thirty-four verbs with their commands",
          layout: "table",
          columns: ["Past", "Present", "To a man", "To a woman", "To a group", "Meaning"],
          rows: rows(`
            جَلَسَ | jalasa | he sat || يَجْلِسُ | yajlisu | he sits || اِجْلِسْ | ijlis | sit! || اِجْلِسِي | ijlisī | sit! (f.) || اِجْلِسُوا | ijlisū | sit! (plural) || to sit
            قَرَأَ | qaraʾa | he read || يَقْرَأُ | yaqraʾu | he reads || اِقْرَأْ | iqraʾ | read! || اِقْرَئِي | iqraʾī | read! (f.) || اِقْرَؤُوا | iqraʾū | read! (plural) || to read
            شَرَحَ | sharaḥa | he explained || يَشْرَحُ | yashraḥu | he explains || اِشْرَحْ | ishraḥ | explain! || اِشْرَحِي | ishraḥī | explain! (f.) || اِشْرَحُوا | ishraḥū | explain! (plural) || to explain
            فَهِمَ | fahima | he understood || يَفْهَمُ | yafhamu | he understands || اِفْهَمْ | ifham | understand! || اِفْهَمِي | ifhamī | understand! (f.) || اِفْهَمُوا | ifhamū | understand! (plural) || to understand
            سَأَلَ | saʾala | he asked || يَسْأَلُ | yasʾalu | he asks || اِسْأَلْ | isʾal | ask! || اِسْأَلِي | isʾalī | ask! (f.) || اِسْأَلُوا | isʾalū | ask! (plural) || to ask
            سَمِعَ | samiʿa | he heard || يَسْمَعُ | yasmaʿu | he hears || اِسْمَعْ | ismaʿ | listen! || اِسْمَعِي | ismaʿī | listen! (f.) || اِسْمَعُوا | ismaʿū | listen! (plural) || to hear, listen
            مَسَحَ | masaḥa | he wiped || يَمْسَحُ | yamsaḥu | he wipes || اِمْسَحْ | imsaḥ | wipe! || اِمْسَحِي | imsaḥī | wipe! (f.) || اِمْسَحُوا | imsaḥū | wipe! (plural) || to wipe
            عَرَضَ | ʿaraḍa | he showed || يَعْرِضُ | yaʿriḍu | he shows || اِعْرِضْ | iʿriḍ | show! || اِعْرِضِي | iʿriḍī | show! (f.) || اِعْرِضُوا | iʿriḍū | show! (plural) || to show, present
            دَفَعَ | dafaʿa | he paid || يَدْفَعُ | yadfaʿu | he pays || اِدْفَعْ | idfaʿ | pay! || اِدْفَعِي | idfaʿī | pay! (f.) || اِدْفَعُوا | idfaʿū | pay! (plural) || to pay; to push
            فَتَحَ | fataḥa | he opened || يَفْتَحُ | yaftaḥu | he opens || اِفْتَحْ | iftaḥ | open! || اِفْتَحِي | iftaḥī | open! (f.) || اِفْتَحُوا | iftaḥū | open! (plural) || to open
            قَطَعَ | qaṭaʿa | he cut || يَقْطَعُ | yaqṭaʿu | he cuts || اِقْطَعْ | iqṭaʿ | cut! || اِقْطَعِي | iqṭaʿī | cut! (f.) || اِقْطَعُوا | iqṭaʿū | cut! (plural) || to cut
            كَتَبَ | kataba | he wrote || يَكْتُبُ | yaktubu | he writes || اُكْتُبْ | uktub | write! || اُكْتُبِي | uktubī | write! (f.) || اُكْتُبُوا | uktubū | write! (plural) || to write
            رَسَمَ | rasama | he drew || يَرْسُمُ | yarsumu | he draws || اُرْسُمْ | ursum | draw! || اُرْسُمِي | ursumī | draw! (f.) || اُرْسُمُوا | ursumū | draw! (plural) || to draw
            خَرَجَ | kharaja | he went out || يَخْرُجُ | yakhruju | he goes out || اُخْرُجْ | ukhruj | go out! || اُخْرُجِي | ukhrujī | go out! (f.) || اُخْرُجُوا | ukhrujū | go out! (plural) || to go out
            دَخَلَ | dakhala | he entered || يَدْخُلُ | yadkhulu | he enters || اُدْخُلْ | udkhul | come in! || اُدْخُلِي | udkhulī | come in! (f.) || اُدْخُلُوا | udkhulū | come in! (plural) || to enter
            طَلَبَ | ṭalaba | he asked for || يَطْلُبُ | yaṭlubu | he asks for || اُطْلُبْ | uṭlub | ask for! || اُطْلُبِي | uṭlubī | ask for! (f.) || اُطْلُبُوا | uṭlubū | ask for! (plural) || to ask for, seek
            دَرَسَ | darasa | he studied || يَدْرُسُ | yadrusu | he studies || اُدْرُسْ | udrus | study! || اُدْرُسِي | udrusī | study! (f.) || اُدْرُسُوا | udrusū | study! (plural) || to study
            اِشْتَرَى | ishtarā | he bought || يَشْتَرِي | yashtarī | he buys || اِشْتَرِ | ishtari | buy! || اِشْتَرِي | ishtarī | buy! (f.) || اِشْتَرُوا | ishtarū | buy! (plural) || to buy
            أَغْلَقَ | aghlaqa | he closed || يُغْلِقُ | yughliqu | he closes || أَغْلِقْ | aghliq | close! || أَغْلِقِي | aghliqī | close! (f.) || أَغْلِقُوا | aghliqū | close! (plural) || to close
            أَحْضَرَ | aḥḍara | he brought || يُحْضِرُ | yuḥḍiru | he brings || أَحْضِرْ | aḥḍir | bring! || أَحْضِرِي | aḥḍirī | bring! (f.) || أَحْضِرُوا | aḥḍirū | bring! (plural) || to bring
            أَجَابَ | ajāba | he answered || يُجِيبُ | yujību | he answers || أَجِبْ | ajib | answer! || أَجِيبِي | ajībī | answer! (f.) || أَجِيبُوا | ajībū | answer! (plural) || to answer
            أَعْطَى | aʿṭā | he gave || يُعْطِي | yuʿṭī | he gives || أَعْطِ | aʿṭi | give! || أَعْطِي | aʿṭī | give! (f.) || أَعْطُوا | aʿṭū | give! (plural) || to give
            ذَاكَرَ | dhākara | he revised || يُذَاكِرُ | yudhākiru | he revises || ذَاكِرْ | dhākir | revise! || ذَاكِرِي | dhākirī | revise! (f.) || ذَاكِرُوا | dhākirū | revise! (plural) || to revise, study
            شَاهَدَ | shāhada | he watched || يُشَاهِدُ | yushāhidu | he watches || شَاهِدْ | shāhid | watch! || شَاهِدِي | shāhidī | watch! (f.) || شَاهِدُوا | shāhidū | watch! (plural) || to watch
            حَاسَبَ | ḥāsaba | he settled the bill || يُحَاسِبُ | yuḥāsibu | he settles the bill || حَاسِبْ | ḥāsib | settle the bill! || حَاسِبِي | ḥāsibī | settle the bill! (f.) || حَاسِبُوا | ḥāsibū | settle the bill! (plural) || to settle up with, hold to account
            تَعَلَّمَ | taʿallama | he learnt || يَتَعَلَّمُ | yataʿallamu | he learns || تَعَلَّمْ | taʿallam | learn! || تَعَلَّمِي | taʿallamī | learn! (f.) || تَعَلَّمُوا | taʿallamū | learn! (plural) || to learn
            عَلَّمَ | ʿallama | he taught || يُعَلِّمُ | yuʿallimu | he teaches || عَلِّمْ | ʿallim | teach! || عَلِّمِي | ʿallimī | teach! (f.) || عَلِّمُوا | ʿallimū | teach! (plural) || to teach
            فَكَّرَ | fakkara | he thought || يُفَكِّرُ | yufakkiru | he thinks || فَكِّرْ | fakkir | think! || فَكِّرِي | fakkirī | think! (f.) || فَكِّرُوا | fakkirū | think! (plural) || to think (with فِي, about)
            صَحَّحَ | ṣaḥḥaḥa | he corrected || يُصَحِّحُ | yuṣaḥḥiḥu | he corrects || صَحِّحْ | ṣaḥḥiḥ | correct! || صَحِّحِي | ṣaḥḥiḥī | correct! (f.) || صَحِّحُوا | ṣaḥḥiḥū | correct! (plural) || to correct
            لَوَّنَ | lawwana | he coloured || يُلَوِّنُ | yulawwinu | he colours || لَوِّنْ | lawwin | colour! || لَوِّنِي | lawwinī | colour! (f.) || لَوِّنُوا | lawwinū | colour! (plural) || to colour
            أَخَذَ | akhadha | he took || يَأْخُذُ | yaʾkhudhu | he takes || خُذْ | khudh | take! || خُذِي | khudhī | take! (f.) || خُذُوا | khudhū | take! (plural) || to take
            وَزَنَ | wazana | he weighed || يَزِنُ | yazinu | he weighs || زِنْ | zin | weigh! || زِنِي | zinī | weigh! (f.) || زِنُوا | zinū | weigh! (plural) || to weigh
            قَالَ | qāla | he said || يَقُولُ | yaqūlu | he says || قُلْ | qul | say! || قُولِي | qūlī | say! (f.) || قُولُوا | qūlū | say! (plural) || to say
            بَاعَ | bāʿa | he sold || يَبِيعُ | yabīʿu | he sells || بِعْ | biʿ | sell! || بِيعِي | bīʿī | sell! (f.) || بِيعُوا | bīʿū | sell! (plural) || to sell`),
        },
        {
          kind: "bullets",
          id: "command-notes",
          items: [
            "Verbs like يُذَاكِرُ and يُعَلِّمُ need no extra ا, because the letter after يُـ already has a vowel: ذَاكِرْ، عَلِّمْ.",
            "Verbs on the pattern أَفْعَلَ keep their own hamza, always with fatḥah: أَغْلِقْ، أَحْضِرْ، أَجِبْ، أَعْطِ.",
            "خُذْ, and كُلْ from يَأْكُلُ, drop the first root letter.",
            "A weak middle letter drops for a man and comes back for a woman or a group: قُلْ، قُولِي، قُولُوا and بِعْ، بِيعِي، بِيعُوا and أَجِبْ، أَجِيبِي، أَجِيبُوا.",
            "A weak last letter drops and leaves its vowel: اِشْتَرِ، أَعْطِ.",
            "Before ال the final sukūn becomes a kasrah, so you can join the words: اِفْتَحِ البَابَ.",
            "The ا of اِفْعَلْ is a joining hamza (هَمْزَةُ الوَصْلِ). It is written without ء and is not said when another word comes before it.",
          ],
        },
        {
          kind: "table",
          id: "arada-pair",
          title: "One hamza changes the meaning",
          layout: "table",
          columns: ["Past", "Present", "Command", "Meaning"],
          rows: rows(`
            عَرَضَ | ʿaraḍa | he showed || يَعْرِضُ | yaʿriḍu | he shows || اِعْرِضْ | iʿriḍ | show! || to show, present
            أَعْرَضَ | aʿraḍa | he turned away || يُعْرِضُ | yuʿriḍu | he turns away || أَعْرِضْ | aʿriḍ | turn away! || to turn away (with عَنْ)`),
        },
        {
          kind: "practice",
          id: "command-practice",
          title: "Correct the command",
          intro: "In class each of these had the wrong command for the person being called. Choose the right one.",
          questions: [
            q("cmd-revise", "Calling the students:", `
              ذَاكِرُوا | dhākirū | revise! (plural)
              ذَاكِرْ | dhākir | ✗ this is for one man
              ذَاكِرِي | dhākirī | ✗ this is for one woman`, "ذَاكِرُوا", "طُلَّاب is a group: ـُوا.", {
              stem: "يَا طُلَّابُ، ___ الدُّرُوسَ.",
              result: n("يَا طُلَّابُ، ذَاكِرُوا الدُّرُوسَ.", "yā ṭullābu, dhākirū d-durūs.", "Students, revise the lessons."),
            }),
            q("cmd-open", "Calling Khalid:", `
              اِفْتَحُوا | iftaḥū | ✗ this is for a group
              اِفْتَحِ | iftaḥi | open! (before ال)
              اِفْتَحِي | iftaḥī | ✗ this is for one woman`, "اِفْتَحِ", "خَالِد is one man: اِفْتَحْ, with a kasrah to join it to البَابَ.", {
              stem: "يَا خَالِدُ، ___ البَابَ.",
              result: n("يَا خَالِدُ، افْتَحِ البَابَ.", "yā khālidu, ftaḥi l-bāb.", "Khalid, open the door."),
            }),
            q("cmd-say", "Calling the Muslims:", `
              قُلْ | qul | ✗ this is for one man
              قُولِي | qūlī | ✗ this is for one woman
              قُولُوا | qūlū | say! (plural)`, "قُولُوا", "مُسْلِمُونَ is a group, and the و of قَالَ comes back.", {
              stem: "يَا مُسْلِمُونَ، ___ لَا إِلَهَ إِلَّا اللهُ.",
              result: n("يَا مُسْلِمُونَ، قُولُوا لَا إِلَهَ إِلَّا اللهُ.", "yā muslimūna, qūlū lā ilāha illā llāh.", "Muslims, say: there is no god but Allah."),
            }),
            q("cmd-bring", "Calling Muhammad:", `
              أَحْضِرُوا | aḥḍirū | ✗ this is for a group
              أَحْضِرِ | aḥḍiri | bring! (before ال)
              أَحْضِرِي | aḥḍirī | ✗ this is for one woman`, "أَحْضِرِ", "مُحَمَّد is one man. أَحْضِرْ keeps its hamza.", {
              stem: "يَا مُحَمَّدُ، ___ القَلَمَ مِنَ المَكْتَبَةِ.",
              result: n("يَا مُحَمَّدُ، أَحْضِرِ القَلَمَ مِنَ المَكْتَبَةِ.", "yā muḥammadu, aḥḍiri l-qalama mina l-maktabah.", "Muhammad, bring the pen from the library."),
            }),
            q("cmd-answer", "Calling Khalid:", `
              أَجِيبُوا | ajībū | ✗ this is for a group
              أَجِبْ | ajib | answer!
              يُجِيبُ | yujību | ✗ this is “he answers”, not a command`, "أَجِبْ", "For one man the weak ي drops: أَجِبْ.", {
              stem: "يَا خَالِدُ، ___ عَنِ السُّؤَالِ.",
              result: n("يَا خَالِدُ، أَجِبْ عَنِ السُّؤَالِ.", "yā khālidu, ajib ʿani s-suʾāl.", "Khalid, answer the question."),
            }),
            q("cmd-sit", "Calling Fatimah:", `
              اِجْلِسِي | ijlisī | sit! (f.)
              اِجْلِسْ | ijlis | ✗ this is for one man
              اِجْلِسُوا | ijlisū | ✗ this is for a group`, "اِجْلِسِي", "فَاطِمَة is one woman: ـِي.", {
              stem: "يَا فَاطِمَةُ، ___ عَلَى الكُرْسِيِّ.",
              result: n("يَا فَاطِمَةُ، اجْلِسِي عَلَى الكُرْسِيِّ.", "yā fāṭimatu, jlisī ʿalā l-kursiyy.", "Fatimah, sit on the chair."),
            }),
          ],
        },
      ],
    },
    {
      id: "in-sentences",
      label: "Verbs in sentences",
      part: 3,
      title: "Asking and answering with every singular pronoun",
      heading: n("إِسْنَادُ المُضَارِعِ لِلضَّمِيرِ المُفْرَدِ", "isnādu l-muḍāriʿi liḍ-ḍamīri l-mufrad", "matching the present verb to a singular pronoun"),
      intro: "Two verbs you use in every class: يَسْأَلُ (he asks) and يُجِيبُ (he answers).",
      blocks: [
        {
          kind: "table",
          id: "ask-answer-table",
          columns: ["Asks the teacher", "Answers the question"],
          layout: "table",
          rows: rows(`
            أَنَا أَسْأَلُ الأُسْتَاذَ. | anā asʾalu l-ustādh. | I ask the teacher. || أَنَا أُجِيبُ عَنِ السُّؤَالِ. | anā ujību ʿani s-suʾāl. | I answer the question.
            أَنْتَ تَسْأَلُ الأُسْتَاذَ. | anta tasʾalu l-ustādh. | You (m.) ask the teacher. || أَنْتَ تُجِيبُ عَنِ السُّؤَالِ. | anta tujību ʿani s-suʾāl. | You (m.) answer the question.
            أَنْتِ تَسْأَلِينَ الأُسْتَاذَ. | anti tasʾalīna l-ustādh. | You (f.) ask the teacher. || أَنْتِ تُجِيبِينَ عَنِ السُّؤَالِ. | anti tujībīna ʿani s-suʾāl. | You (f.) answer the question.
            هُوَ يَسْأَلُ الأُسْتَاذَ. | huwa yasʾalu l-ustādh. | He asks the teacher. || هُوَ يُجِيبُ عَنِ السُّؤَالِ. | huwa yujību ʿani s-suʾāl. | He answers the question.
            هِيَ تَسْأَلُ الأُسْتَاذَ. | hiya tasʾalu l-ustādh. | She asks the teacher. || هِيَ تُجِيبُ عَنِ السُّؤَالِ. | hiya tujību ʿani s-suʾāl. | She answers the question.`),
        },
        {
          kind: "practice",
          id: "story-practice",
          title: "Ahmad comes home: correct the verbs",
          intro: "The class story had the wrong verb each time. The verb must match who did it: Ahmad (he) or his mother (she).",
          questions: [
            q("story-slept", "Ahmad slept on the bed after exercise.", `
              نَامَتْ | nāmat | ✗ this is for “she”
              نَامَ | nāma | he slept`, "نَامَ", "أَحْمَدُ is a man.", {
              stem: "أَحْمَدُ ___ عَلَى الفِرَاشِ بَعْدَ الرِّيَاضَةِ.",
              result: n("أَحْمَدُ نَامَ عَلَى الفِرَاشِ بَعْدَ الرِّيَاضَةِ.", "aḥmadu nāma ʿalā l-firāshi baʿda r-riyāḍah.", "Ahmad slept on the bed after exercise."),
            }),
            q("story-happy", "His mother was happy that he came home.", `
              فَرِحَتْ | fariḥat | she was happy
              فَرِحَ | fariḥa | ✗ this is for “he”`, "فَرِحَتْ", "أُمُّهُ is a woman: ـَتْ. You can also say أُمُّهُ فَرِحَةٌ.", {
              stem: "وَأُمُّهُ ___ لِرُجُوعِهِ إِلَى البَيْتِ.",
              result: n("وَأُمُّهُ فَرِحَتْ لِرُجُوعِهِ إِلَى البَيْتِ.", "wa-ummuhu fariḥat li-rujūʿihi ilā l-bayt.", "And his mother was happy that he came home."),
            }),
            q("story-woke", "He woke up and found that his mother had cooked.", `
              اِسْتَيْقَظُوا | istayqaẓū | ✗ this is for a group
              اِسْتَيْقَظَ | istayqaẓa | he woke up
              اِسْتَيْقِظْ | istayqiẓ | ✗ this is a command: wake up!`, "اِسْتَيْقَظَ", "One man, in the past: اِسْتَيْقَظَ. After أَنَّ (that) the noun takes fatḥah: أُمَّهُ.", {
              stem: "___ مِنَ النَّوْمِ وَوَجَدَ أَنَّ أُمَّهُ طَبَخَتْ.",
              result: n("اِسْتَيْقَظَ مِنَ النَّوْمِ وَوَجَدَ أَنَّ أُمَّهُ طَبَخَتْ.", "istayqaẓa mina n-nawmi wa-wajada anna ummahu ṭabakhat.", "He woke up and found that his mother had cooked."),
            }),
            q("story-said", "His mother said to him: good morning, my son.", `
              قَالَ | qāla | ✗ this is for “he”
              قَالَتْ | qālat | she said`, "قَالَتْ", "أُمُّهُ is a woman: قَالَتْ.", {
              stem: "___ أُمُّهُ لَهُ: صَبَاحُ الخَيْرِ يَا وَلَدِي.",
              result: n("قَالَتْ أُمُّهُ لَهُ: صَبَاحُ الخَيْرِ يَا وَلَدِي.", "qālat ummuhu lahu: ṣabāḥu l-khayri yā waladī.", "His mother said to him: good morning, my son."),
            }),
          ],
        },
        {
          kind: "examples",
          id: "story-words",
          title: "Other words in this part",
          items: items(`
            رِيَاضَة | riyāḍah | exercise, sport
            رُجُوع | rujūʿ | return, coming back
            فَرِح / فَرِحَة | fariḥ / fariḥah | happy (m. / f.)
            وَلَد / أَوْلَاد | walad / awlād | boy, son / boys, children
            جُمْلَة / جُمَل | jumlah / jumal | sentence / sentences`),
        },
      ],
    },
    {
      id: "noun-endings",
      label: "Why endings change",
      part: 3,
      title: "Why the ending of a noun changes",
      heading: n("الإِعْرَابُ", "al-iʿrāb", "the changing of endings"),
      intro: "A noun normally ends in ḍamma (رَفْع). The ending changes when another word acts on it. That word is called an عَامِل, a “worker”.",
      blocks: [
        {
          kind: "table",
          id: "irab-table",
          columns: ["Sentence", "Ending", "What acts on it"],
          layout: "table",
          rows: rows(`
            هَذَا مُحَمَّدٌ. | hādhā muḥammad. | This is Muhammad. || Ḍamma: رَفْع || Nothing changes it: this is the normal ending
            رَأَيْتُ مُحَمَّدًا. | raʾaytu muḥammadan. | I saw Muhammad. || Fatḥah: نَصْب || The verb: Muhammad is the one seen
            مَرَرْتُ بِمُحَمَّدٍ. | marartu bi-muḥammad. | I passed by Muhammad. || Kasrah: جَرّ || The particle بِـ`),
        },
        {
          kind: "table",
          id: "word-types",
          title: "The three kinds of word",
          columns: ["Kind", "Examples"],
          rows: rows(`
            اِسْم | ism | noun || رَجُل | rajul | man
            فِعْل | fiʿl | verb || كَتَبَ | kataba | he wrote
            حَرْف | ḥarf | particle || مِنْ، إِلَى، عَلَى، فِي | min, ilā, ʿalā, fī | from, to, on, in`),
        },
        {
          kind: "table",
          id: "ista-meaning",
          title: "What اِسْتَـ adds",
          columns: ["Word", "Meaning"],
          rows: rows(`
            طَلَب | ṭalab | request, seeking || What اِسْتَـ at the start of a verb often means
            اليَقَظَة | al-yaqaẓah | wakefulness || اِسْتَيْقَظَ is built from this word`),
        },
        {
          kind: "examples",
          id: "grammar-words",
          title: "Grammar words from the class",
          items: items(`
            مُفْرَد | mufrad | singular
            مُثَنَّى | muthannā | dual
            جَمْع | jamʿ | plural
            مُذَكَّر | mudhakkar | masculine
            مُؤَنَّث | muʾannath | feminine
            ضَمِير / ضَمَائِر | ḍamīr / ḍamāʾir | pronoun / pronouns
            مَاضٍ | māḍin | past tense
            مُضَارِع | muḍāriʿ | present tense
            أَمْر | amr | command
            مَصْدَر | maṣdar | verbal noun
            عَامِل | ʿāmil | a word that changes the next word’s ending; a worker
            رَفْع | rafʿ | the ḍamma ending
            نَصْب | naṣb | the fatḥah ending
            جَرّ | jarr | the kasrah ending
            أَصْل | aṣl | origin, normal state`),
        },
      ],
    },
    {
      id: "self-test",
      label: "Self-test",
      part: 3,
      title: "Self-test",
      blocks: [
        {
          kind: "quiz",
          id: "self-test-quiz",
          items: [
            { id: "vp-write", question: "Tell a man, a woman and a group to write.", answer: n("اُكْتُبْ، اُكْتُبِي، اُكْتُبُوا", "uktub, uktubī, uktubū", "write! (to a man, a woman, a group)") },
            { id: "vp-they", question: "Say “they (men) did” and “they (women) did”.", answer: n("فَعَلُوا، فَعَلْنَ", "faʿalū, faʿalna", "they did (m.), they did (f.)") },
            { id: "vp-two", question: "Say “you two do”.", answer: n("تَفْعَلَانِ", "tafʿalāni", "you two do") },
            { id: "vp-sell", question: "Tell a man, then a group, to sell.", answer: n("بِعْ، بِيعُوا", "biʿ, bīʿū", "sell! (to a man, to a group)"), note: "The ي drops for one man and comes back for a group." },
            { id: "vp-fan", question: "Give the dual and plural of مِرْوَحَة (a fan).", answer: n("مِرْوَحَتَانِ، مَرَاوِح", "mirwaḥatāni, marāwiḥ", "two fans, fans") },
            { id: "vp-weak", question: "Which three letters are weak?", answer: "و، ا and ي." },
          ],
        },
      ],
    },
  ],
  sentenceWords: items(`
    وَأَجِبْ | wa-ajib | and answer!
    المُفْرَدُ | al-mufradu | the singular
    وَالمُثَنَّى | wal-muthannā | and the dual
    وَالجَمْعُ | wal-jamʿu | and the plural
    سَالِمٌ | sālimun | sound (a plural that keeps the word whole)
    تَكْسِيرٍ | taksīrin | breaking (as in broken plural)
    حَاضِرٌ | ḥāḍirun | present, here
    وَغَائِبٌ | wa-ghāʾibun | and absent
    غَائِب | ghāʾib | absent
    المَاضِي | al-māḍī | the past
    وَالمُضَارِعُ | wal-muḍāriʿu | and the present
    المُضَارِعِ | al-muḍāriʿi | the present tense
    الأَمْرِ | al-amri | the command
    إِسْنَادُ | isnādu | attaching (a verb to its subject)
    لِلضَّمِيرِ | liḍ-ḍamīri | to the pronoun
    أَحْمَدُ | aḥmadu | Ahmad (a name)
    فَاطِمَةُ | fāṭimatu | Fatimah (a name)
    خَالِدُ | khālidu | Khalid (when called)
    مُحَمَّدُ | muḥammadu | Muhammad (when called)
    مُحَمَّدًا | muḥammadan | Muhammad (as the object)
    بِمُحَمَّدٍ | bi-muḥammadin | by Muhammad
    كُرَةَ | kurata | ball (of)
    القَدَمِ | al-qadami | the foot
    الطَّعَامَ | aṭ-ṭaʿāma | the food (as the object)
    إِلَى | ilā | to
    عَلَى | ʿalā | on
    فِي | fī | in
    مِنَ | mina | from (before ال)
    عَنِ | ʿani | about, to (before ال)
    بَعْدَ | baʿda | after
    بَاكِسْتَانَ | bākistāna | Pakistan
    القُرْآنَ | al-qurʾāna | the Qur’an
    المَسْجِدِ | al-masjidi | the mosque
    البَيْتِ | al-bayti | the house, home
    المَكْتَبَةِ | al-maktabati | the library
    حُرُوفُ | ḥurūfu | letters (of)
    العِلَّةِ | al-ʿillati | weakness (of a letter)
    فَاءُ | fāʾu | the letter fāʾ (of)
    عَيْنُ | ʿaynu | the letter ʿayn (of)
    لَامُ | lāmu | the letter lām (of)
    الكَلِمَةِ | al-kalimati | the word
    حَسِبَ | ḥasiba | he thought, reckoned
    يَا | yā | O (calling someone)
    الدُّرُوسَ | ad-durūsa | the lessons (as the object)
    البَابَ | al-bāba | the door (as the object)
    القَلَمَ | al-qalama | the pen (as the object)
    السُّؤَالِ | as-suʾāli | the question
    الكُرْسِيِّ | al-kursiyyi | the chair
    الأُسْتَاذَ | al-ustādha | the teacher (as the object)
    لَا | lā | no, not
    إِلَهَ | ilāha | god, one worthy of worship
    إِلَّا | illā | except
    اللهُ | allāhu | Allah
    أَسْأَلُ | asʾalu | I ask
    تَسْأَلُ | tasʾalu | you ask (m.); she asks
    تَسْأَلِينَ | tasʾalīna | you ask (f.)
    أُجِيبُ | ujību | I answer
    تُجِيبُ | tujību | you answer (m.); she answers
    تُجِيبِينَ | tujībīna | you answer (f.)
    الفِرَاشِ | al-firāshi | the bed
    الرِّيَاضَةِ | ar-riyāḍati | the exercise, sport
    وَأُمُّهُ | wa-ummuhu | and his mother
    أُمَّهُ | ummahu | his mother (as the object)
    لِرُجُوعِهِ | li-rujūʿihi | at his return, that he came back
    النَّوْمِ | an-nawmi | sleep
    وَوَجَدَ | wa-wajada | and he found
    أَنَّ | anna | that
    طَبَخَتْ | ṭabakhat | she cooked
    لَهُ | lahu | to him
    صَبَاحُ | ṣabāḥu | morning (of)
    الخَيْرِ | al-khayri | goodness
    وَلَدِي | waladī | my son
    هَذَا | hādhā | this (m.)
    رَأَيْتُ | raʾaytu | I saw
    مَرَرْتُ | marartu | I passed (by)
    ـَانِ | -āni | dual ending
    ـُونَ | -ūna | ending for a group of men
    ـَات | -āt | sound feminine plural ending
    ـُوا | -ū | ending for a group (past and command)
    الشَّمْس | ash-shams | the sun
    أ | ʾalif | hamza written on an alif
    ؤ | hamza ʿalā wāw | hamza written on a wāw
    ئ | hamza ʿalā yāʾ | hamza written on a yāʾ
    سَأَفْعَلُ | sa-afʿalu | I will do
    حَفِظَ | ḥafiẓa | he memorised
    كَرُمَ | karuma | he was generous, noble
    لَعِبَ | laʿiba | he played
    أَكَلَ | akala | he ate
    سَافَرَ | sāfara | he travelled
    مَشَى | mashā | he walked
    كُلْ | kul | eat!
    يَأْكُلُ | yaʾkulu | he eats
    ال | al- | the
    هَمْزَةُ | hamzatu | hamza (of)
    الوَصْلِ | al-waṣli | joining
    اِسْتَـ | ista- | the letters that start Form X verbs
    لَوْح | lawḥ | board, tablet
    لَوْحَانِ | lawḥāni | two boards, two tablets
    يَقِيلُ | yaqīlu | he takes a midday nap
    قِلْتُ | qiltu | I took a midday nap
    تَلْعَبُ | talʿabu | she plays
    يَلْعَبُونَ | yalʿabūna | they play
    تَأْكُلِينَ | taʾkulīna | you eat (f.)
    يُسَافِرُ | yusāfiru | he travels
    تُسَافِرِينَ | tusāfirīna | you travel (f.)
    يَقْرَؤُونَ | yaqraʾūna | they read
    يَمْشِيَانِ | yamshiyāni | they two walk
    تَمْشِي | tamshī | she walks
    اِسْتَيْقَظُوا | istayqaẓū | they woke up
  `),
};
