tatoeba.json: Chinese sentences and their English translations from Tatoeba (https://tatoeba.org), exports of 24 December 2026,
licensed CC BY 2.0 FR (https://creativecommons.org/licenses/by/2.0/fr/deed.en). The authors are the Tatoeba members named in the file:
each row is [sentence, English, id of the Chinese sentence, its author, id of the English sentence, its author]; the two author numbers
point into the `authors` list at the top. A sentence's page is https://tatoeba.org/en/sentences/show/<id>.
The app shows both names and a link after every answer.

Changed for Language OS: spaces between words, pinyin after some words (from Tatoeba's own transcriptions, checked by rules),
full-width punctuation and a full stop where there was none. No audio is used: most Tatoeba audio has no open licence.

Left out: sentences with words the app does not teach, very short or long ones, copies, ones a member marked as wrong, ones whose pinyin
is not certain, and content that does not suit a study app. To build it again: scripts/build-tatoeba.cjs (the steps are at its top).
