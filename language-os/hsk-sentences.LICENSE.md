hsk-sentences.json and zh-examples.json: Chinese sentences with pinyin and English from hsk-sentences-audio by no7z
(https://github.com/no7z/hsk-sentences-audio, `dist/sentences.json`, read on 24 Dec 2026), licensed CC BY-SA 4.0
(https://creativecommons.org/licenses/by-sa/4.0/). Its word readings come from CC-CEDICT (CC BY-SA 4.0). Both files are shared under CC BY-SA 4.0.
The app shows a link and the licence after every practice answer and under the word lists.

- hsk-sentences.json: `[words with spaces, English, id in the source]`. Only sentences whose words are all in the app and that are not in tatoeba.json,
  stories.json or sentences.json.
- zh-examples.json: `{word: [sentence, pinyin, English]}`, one short sentence for each word that has one.

Changed for Language OS: spaces between words, pinyin left out where it is the card's. Left out: sentences with a reading that is not certain, content that does not
suit a study app, and the recordings (610 MB; the app uses the device's voice). To build again: scripts/build-hsk-sentences.cjs.
Only a sample was read by hand; no native speaker checked it.
