<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <img src="assets/banner-light.png" alt="CommonMic logo with sound waves turning into clear lines of text" width="100%">
  </picture>

  <h1>CommonMic</h1>
  <p><strong>Speak your language, write like a native</strong></p>
  <p>Write English for friends, school, and work.</p>
  <p>
    <a href="https://chromewebstore.google.com/detail/commonmic-speak-your-lang/eccpolpddogddbingocbgndpdkdlmnei"><strong>Add to Chrome</strong></a>
    · <a href="../../releases/latest">Newest version (zip)</a>
    · <a href="#install">Install</a>
    · <a href="#where-your-words-go">Privacy</a>
  </p>
</div>

<p align="center">
  <img src="assets/demo-team-chat.gif" alt="Moving demo of a team chat. Selam speaks Amharic, Wei speaks Mandarin and Priya speaks Hindi. Each message appears in the chat in English. Jake types his in English." width="860">
</p>
<p align="center"><em>Everyone speaks their own language. The chat stays in English.</em></p>

Speak any of 70 languages and get English where you type. Most are in beta. Works in Google Docs, email, and most text boxes. Free, for Chrome 123 or newer on a computer.

### Email someone important

<p align="center">
  <img src="assets/demo-student-email.gif" alt="Moving demo of an email. Lucía, a student, asks her professor in Spanish for two more days on an essay. The email appears in English, she sends it, and the professor says yes." width="760">
</p>
<p align="center"><em>Say it in Spanish. Send it in English.</em></p>

Both demos have "Skip the check" turned on. It is off at first, so you see the English before it goes in.

| Language | You say | You get |
| --- | --- | --- |
| Spanish | Hola profesor, perdón por llegar tarde a clase hoy. El bus tuvo un retraso y no pude avisar antes. | Professor, sorry I was late to class today. The bus was delayed and I couldn't let you know beforehand. |
| Mandarin (beta) | 嗨，你今晚有空吗？要不要一起吃晚饭，顺便聊聊周末的作业？ | Hey, are you free tonight? Want to have dinner together and talk about the weekend homework while we're at it? |
| Hindi (beta) | नमस्ते टीम, आज की रिपोर्ट थोड़ी लेट होगी। मैं डेटा चेक कर रहा हूँ, शाम तक भेज दूँगा। | Hi team, today's report will be a bit late. I'm checking the data and I'll send it by this evening. |

## What it does

- **Hold to talk.** Hold `Alt+Shift+V`, speak, and let go. It finds the chat or text box for you.
- **Check first.** Fix anything in the draft. By default, nothing goes in until you press `Enter`. `Esc` cancels.
- **Translate text.** Paste text into the Translate tab and get it in English or one of 20 other languages.
- **5 free uses a day.** No account. Add your own Anthropic API key if you need more.
- **70 languages.** Spanish and plain English dictation, plus 68 more in beta. Search for yours in the popup.
- **Write in another language.** Speak English and get it written in one of 20 languages (beta).

## Screenshots

| Email to a professor (Spanish) | Text to a friend (Mandarin, beta) |
| --- | --- |
| <img src="assets/screenshot-1-spanish.png" alt="CommonMic turning spoken Spanish into an email to a professor" width="100%"> | <img src="assets/screenshot-2-mandarin.png" alt="CommonMic turning spoken Mandarin (beta) into a text to a friend" width="100%"> |
| **Email to a team (Hindi, beta)** | **Speak, or paste text to translate** |
| <img src="assets/screenshot-3-hindi.png" alt="CommonMic turning spoken Hindi (beta) into an email to a team" width="100%"> | <img src="assets/screenshot-4-popup.png" alt="The CommonMic popup, with a Speak tab that is listening and a Translate tab showing Spanish turned into English" width="100%"> |

<p align="center">
  <img src="assets/demo.gif" alt="Moving demo: speak Spanish, Mandarin or Hindi, and get a clear English message" width="760">
</p>
<p align="center"><em>Another look: speak, check the English, press Enter.</em></p>

## How it works

<p align="center">
  <img src="assets/how-it-works.svg" alt="Diagram: your computer turns your voice into text (Chrome sends it to Google until the language file is ready, or if it can't run). The text goes through CommonMic's server to Claude (or straight to Anthropic with your own key), English comes back for you to check, then it goes into your text box" width="100%">
</p>

Your computer turns your voice into text once the language file is ready. Until then, or if it can't run, Chrome sends your voice to Google. Claude writes the English. You check it before it goes in.

## Install

**From the Chrome Web Store:** [add CommonMic to Chrome](https://chromewebstore.google.com/detail/commonmic-speak-your-lang/eccpolpddogddbingocbgndpdkdlmnei). It updates by itself. It's an older version until Google approves the update.

**Newest version, by zip:**

1. [Download the zip](../../releases/latest) and unzip it.
2. Keep the `commonmic` folder somewhere permanent, like Documents.
3. Open `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and pick the `commonmic` folder.
5. Follow the welcome steps and allow the microphone.

**Use it:** Hold `Alt+Shift+V`, talk, and let go. Or tap it once to talk hands-free, then press `V`. It also stops after 7 quiet seconds. `Enter` inserts. `Esc` cancels.

## Where your words go

CommonMic asks before it sends anything, and it only listens after you start. Your computer turns your voice into text once the language file is ready. Until then, or if it can't run, Chrome sends your voice to Google. The text, plus any names or terms you saved, goes through CommonMic's server to Anthropic's Claude. Text you paste in the Translate tab goes to Anthropic's Claude the same way, only after you press Translate. With your own key, it goes straight to Anthropic. The server doesn't save your words. To count free uses, it keeps a random install number and your IP address, both scrambled.

<details>
<summary>Good to know &amp; license</summary>

- The zip version doesn't update by itself. Download the new zip when there is one.
- Keep the folder. Deleting it stops CommonMic.
- Each language needs its own file, about 35 to 50 MB. It downloads once, and the last three stay saved.
- Doesn't work on Chrome's own pages.
- Free uses can run out for everyone. They come back next month.
- **License:** GPL-3.0 ([LICENSE](LICENSE)). Includes parts of Dictum and Anthropic's library (both MIT) and Figtree (SIL Open Font License). Licenses are in the folder.

</details>

Privacy policy: https://commonmic.commonmic.workers.dev/privacy · Report a problem: [open an issue](../../issues) or email commonmic.dev@gmail.com
