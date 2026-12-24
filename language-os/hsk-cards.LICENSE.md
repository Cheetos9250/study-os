hsk-cards.json: the word lists (which words are HSK 1, 2, 3), pinyin and English meanings come from
complete-hsk-vocabulary by Yanis Zafiropulos (MIT, https://github.com/drkameleon/complete-hsk-vocabulary,
the `new-1`, `new-2` and `new-3` levels of the HSK 3.0 standard; the first 783 rows came from its
wordlists/exclusive/newest lists), whose meanings derive from CC-CEDICT (CC BY-SA 4.0). Pinyin and meanings were
corrected in places. Thai meanings exist only on the first 783 rows (written for Language OS, never shown).

Checked on 13 Dec 2026 against the official HSK 3.0 list (PRC Ministry of Education, March 2021; 500 / 772 / 973 words for levels 1 / 2 / 3)
as copied in ivankra/hsk30 (hsk30.csv, MIT): every official word of levels 1-3 is in the app (in this file or in the lessons), each with the
official level; 表示 was missing and was added. About 90 extra words (older HSK lists, mostly official level 4+) are kept so their cards and progress stay.

Update 13 Dec 2026: levels 1-3 now follow the 2026 HSK 3.0 revision (300 / 200 / 500 new words per level; cumulative 300 / 500 / 1000), read from the
GoEast Mandarin "New HSK Vocabulary List Level 1~3 v1.0", which follows the New HSK Official Examination Outline (Dec 2025); the official outline PDF itself was not read.
Level 4 in this file means "More words": words of the 2021 list or older lists that the 2026 levels 1-3 do not have (kept so cards and progress stay).

Update 24 Dec 2026: 20 "More words" rows had the pinyin of a rare reading (弄 lòng, 提 dī, 结果 jiē guǒ …); they now have the usual one, found by comparing every card
with the readings in Tatoeba's sentences. The English of those rows and of 背, 当, 强 and 朝 was corrected too.

Update 25 Dec 2026: the English of 187 rows was rewritten by AI (Claude) against the Thai meaning on the card, because the first meaning taken from
CC-CEDICT was a surname, a place, a note such as "variant of" or a less common use (成功 a town in Taiwan, 克 Croatia, 和平 a district). Five rows got the reading of the
everyday meaning (结实 jiē shi, 所长 suǒ zhǎng, 本事 běn shi, 工夫 gōng fu, 生意 shēng yi), 79 rows a better topic, and the Thai of 重,
假 and 所长 now fits the reading on the card. In 126 more rows the main meaning was put before a less common one (种 kind before seed). Not checked by a teacher.

bank-zh.json (24 Dec 2026): the HSK 4, 5 and 6 words of the 2026 syllabus (972 / 1,547 / 1,684), the `newest-4` to `newest-6` levels of
complete-hsk-vocabulary (MIT; meanings from CC-CEDICT, CC BY-SA 4.0, shortened here). This file is shared under CC BY-SA 4.0. The Thai meanings were
written by AI (Claude) for Language OS and have not been checked by a teacher. Pinyin was compared with a second source (the readings in
hsk-sentences-audio and the 2021 HSK list); 29 readings were changed. 一 and 不 keep their dictionary tone, as on the cards.
