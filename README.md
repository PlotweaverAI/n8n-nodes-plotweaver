# PlotWeaver nodes for n8n

<p align="center"><img src="https://raw.githubusercontent.com/PlotweaverAI/n8n-nodes-plotweaver/main/assets/banner.png" alt="PlotWeaver nodes for n8n" width="100%"></p>

[![npm](https://img.shields.io/npm/v/n8n-nodes-plotweaver?style=flat&labelColor=001F22&color=C5FF00)](https://www.npmjs.com/package/n8n-nodes-plotweaver)
[![License](https://img.shields.io/badge/license-MIT-C5FF00?labelColor=001F22)](https://github.com/PlotweaverAI/n8n-nodes-plotweaver/blob/main/LICENSE.md)
[![X](https://img.shields.io/badge/X-plotweaverapp-C5FF00?labelColor=001F22)](https://x.com/plotweaverapp)

An [n8n](https://n8n.io) community node for [PlotWeaver](https://www.plotweaver.app): speech AI for African languages.

Generate natural speech, transcribe recordings and videos, clone voices and translate in Yorùbá, Hausa, Igbo, Nigerian Pidgin, Nigerian English and many more African languages, inside your n8n workflows. No code needed.

Full guide and reference: **[www.plotweaver.app/docs/sdks/n8n](https://www.plotweaver.app/docs/sdks/n8n)**

## Install

In n8n, open **Settings > Community nodes**, choose **Install**, and enter:

```
n8n-nodes-plotweaver
```

For a self-hosted n8n started from the command line, you can also run `npm install n8n-nodes-plotweaver` in `~/.n8n/nodes` and restart n8n. See the [n8n guide to community nodes](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Create an API key in the [PlotWeaver app](https://app.plotweaver.app) under **API Keys**. It starts with `pw_prod_`.
2. In n8n, add a **PlotWeaver API** credential and paste the key.

n8n checks the key when you save the credential. Usage is billed to the PlotWeaver account the key belongs to; see [pricing](https://www.plotweaver.app/pricing).

## Operations

| Resource | Operation | What it does |
|---|---|---|
| Speech | Generate | Turns text into speech and returns a WAV file. Pick the language and a built-in or cloned voice from the lists. Numbers, money and dates are read as words. |
| Transcription | Transcribe | Turns a recording or video from a binary field into text, with the languages heard. Can return timed segments, or an SRT or WebVTT subtitle file. Yorùbá, Hausa, Igbo, Pidgin, English and speech that mixes them are detected; for Swahili, Zulu, Amharic and the other beta languages, give the language. |
| Translation | Translate | Translates up to 2,000 characters between English, Yorùbá, Hausa, Igbo and Nigerian Pidgin. |
| Voice | Get Many | Lists built-in and cloned voices, optionally for one language. |
| Voice | Clone | Makes a voice from 5 to 10 seconds of one person, with their permission. Use the new voice in **Speech > Generate**. |
| Document | Extract Text | Gets the readable text of a web page, PDF or Word file, ready to speak. Not billed. |

The models behind each operation are picked for you:

| Model | Used for |
|---|---|
| STORM v1.5 | Built-in voices for Yorùbá, Hausa, Igbo, Nigerian Pidgin and Nigerian English |
| STORM Gust 1.0 | Cloned voices in the five Nigerian languages |
| STORM Ensemble 3.0 | Built-in voices for 57 African languages outside Nigeria |
| STORM v3 | 70 African languages, with a preset or cloned voice |
| STORM ASR 2.0 | Speech to text for the five Nigerian languages and speech that mixes them |
| STORM ASR 3.0 (beta) | Speech to text for 20 more African languages |
| STORM MT 2.0 | Translation between `en`, `yo`, `ha`, `ig` and `pcm` |

## Example workflows

**Read an article aloud in Yorùbá.** Document > Extract Text from the article URL, then Translation > Translate to Yorùbá, then Speech > Generate. Import [examples/article-to-audio.json](examples/article-to-audio.json) into n8n to start from it.

**Subtitle every new video.** A trigger for new files in your storage (Google Drive, S3, Dropbox), then Transcription > Transcribe with **Output** set to **SRT Subtitles**, then upload the `.srt` file next to the video.

**Answer voice notes.** A WhatsApp or Telegram trigger that receives a voice note, then Transcription > Transcribe, then your AI agent or logic, then Speech > Generate in the same language (`detected_language` from the transcript) and send the audio back.

**Daily briefing in Hausa.** A schedule trigger, your data or news source, Translation > Translate to Hausa, Speech > Generate, then send the file by email or messaging.

## Tips

- Write Yorùbá with full tone marks, Igbo with its dotted letters (ị, ọ, ụ, ṅ) and Hausa with its hooked letters (ɓ, ɗ, ƙ): the voice reads exactly what is written.
- Add names and specialist words in **Transcription > Options > Key Terms**, separated by commas. Add how a term sounds after a `|`, for example `Lonart|lo nat`.
- Turn on **Settings > Continue on Fail** on the node to keep a workflow going when one item fails; the error is in that item's `error` field.

## Compatibility

Built on n8n's node API version 1, for n8n 1.0 and later. Needs no other packages.

## Links

- [API documentation](https://github.com/PlotweaverAI/Plotweaver-api-docs)
- [PlotWeaver app](https://app.plotweaver.app)
- Other ways to use PlotWeaver: [Python](https://github.com/PlotweaverAI/plotweaver-python), [JavaScript](https://github.com/PlotweaverAI/plotweaver-js), [Flutter](https://github.com/PlotweaverAI/plotweaver-flutter), [React Native](https://github.com/PlotweaverAI/plotweaver-react-native), [MCP for AI assistants](https://github.com/PlotweaverAI/Plotweaver-mcp-docs)

## Development

```bash
npm ci
npm run dev    # starts n8n with this node loaded, at http://localhost:5678
npm run lint
npm test
```

## Support

Write to [info@plotweaver.app](mailto:info@plotweaver.app). Report security issues to the same address.

## License

MIT. See [LICENSE.md](LICENSE.md).
