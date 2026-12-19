// Runs the built node with a stand-in for n8n's execution context.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PlotWeaver } = require('../dist/nodes/PlotWeaver/PlotWeaver.node.js');
const { PlotWeaverApi } = require('../dist/credentials/PlotWeaverApi.credentials.js');

function context({ params, responses, binary, continueOnFail = false }) {
	const calls = [];
	const items = [{ json: {}, binary: binary ? { data: binary.meta } : undefined }];
	const ctx = {
		calls,
		getInputData: () => items,
		getNode: () => ({ name: 'PlotWeaver', type: 'n8n-nodes-plotweaver.plotWeaver', typeVersion: 1, parameters: {} }),
		getNodeParameter: (name, _i, fallback) => (name in params ? params[name] : fallback),
		getCurrentNodeParameter: (name) => params[name],
		continueOnFail: () => continueOnFail,
		helpers: {
			async httpRequestWithAuthentication(cred, options) {
				calls.push({ cred, options });
				const r = responses.shift();
				if (r instanceof Error) throw r;
				return r;
			},
			assertBinaryData: () => binary.meta,
			getBinaryDataBuffer: async () => binary.data,
			prepareBinaryData: async (data, fileName, mimeType) => ({ data: data.toString('base64'), fileName, mimeType }),
		},
	};
	return ctx;
}

const node = new PlotWeaver();

test('credential sends the key as X-API-Key and tests against /voices', () => {
	const c = new PlotWeaverApi();
	assert.equal(c.authenticate.properties.headers['X-API-Key'], '={{$credentials.apiKey}}');
	assert.equal(c.test.request.url, '/voices');
	assert.equal(c.properties[0].typeOptions.password, true);
});

test('speech: generate returns the WAV as binary', async () => {
	const ctx = context({
		params: { resource: 'speech', operation: 'generate', text: 'Ẹ kú àárọ̀', language: 'yo', voiceId: 'aderonke', binaryPropertyName: 'audio', options: { normalize: false } },
		responses: [{ body: Buffer.from('RIFF....WAVE'), headers: { 'x-model': 'storm-v1', 'x-voice': 'aderonke', 'x-characters': '10' } }],
	});
	const [[out]] = await node.execute.call(ctx);
	const req = ctx.calls[0];
	assert.equal(req.cred, 'plotWeaverApi');
	assert.equal(req.options.url, 'https://api.plotweaver.app/v1/speech');
	assert.deepEqual(req.options.body, { text: 'Ẹ kú àárọ̀', language: 'yo', voice_id: 'aderonke', normalize: false });
	assert.equal(req.options.encoding, 'arraybuffer');
	assert.equal(out.binary.audio.fileName, 'speech.wav');
	assert.equal(out.binary.audio.mimeType, 'audio/wav');
	assert.equal(out.json.voice, 'aderonke');
	assert.equal(out.json.characters, 10);
});

test('transcription: sends the file and options as multipart', async () => {
	const ctx = context({
		params: { resource: 'transcription', operation: 'transcribe', binaryPropertyName: 'data', output: 'json', options: { keyterms: 'Coartem, Lonart|lo nat', timestamps: true, domain: 'medical' } },
		responses: [{ body: { text: 'Take Coartem twice a day', detected_language: 'en' }, headers: {} }],
		binary: { meta: { fileName: 'note.m4a', mimeType: 'audio/mp4' }, data: Buffer.from([1, 2, 3]) },
	});
	const [[out]] = await node.execute.call(ctx);
	const { options } = ctx.calls[0];
	assert.match(options.headers['Content-Type'], /^multipart\/form-data; boundary=/);
	const body = options.body.toString('latin1');
	assert.match(body, /name="keyterms"\r\n\r\n\["Coartem","Lonart\|lo nat"\]\r\n/);
	assert.match(body, /name="timestamps"\r\n\r\nsegment\r\n/);
	assert.match(body, /name="domain"\r\n\r\nmedical\r\n/);
	assert.match(body, /name="file"; filename="note.m4a"\r\nContent-Type: audio\/mp4\r\n\r\n\x01\x02\x03\r\n/);
	assert.ok(body.endsWith('--\r\n'));
	assert.equal(out.json.text, 'Take Coartem twice a day');
});

test('transcription: SRT output comes back as a file', async () => {
	const ctx = context({
		params: { resource: 'transcription', operation: 'transcribe', binaryPropertyName: 'data', output: 'srt', options: {} },
		responses: [{ body: Buffer.from('1\n00:00:00,000 --> 00:00:01,000\nSannu\n'), headers: {} }],
		binary: { meta: { fileName: 'clip.mp4', mimeType: 'video/mp4' }, data: Buffer.from([0]) },
	});
	const [[out]] = await node.execute.call(ctx);
	assert.match(ctx.calls[0].options.body.toString(), /name="response_format"\r\n\r\nsrt/);
	assert.equal(out.binary.data.fileName, 'clip.srt');
	assert.match(out.json.subtitles, /Sannu/);
});

test('translation: translate', async () => {
	const ctx = context({
		params: { resource: 'translation', operation: 'translate', text: 'Good morning', sourceLanguage: 'en', targetLanguage: 'ha' },
		responses: [{ body: { translated_text: 'Barka da safe' }, headers: {} }],
	});
	const [[out]] = await node.execute.call(ctx);
	assert.deepEqual(ctx.calls[0].options.body, { text: 'Good morning', source_language: 'en', target_language: 'ha' });
	assert.equal(out.json.translated_text, 'Barka da safe');
});

test('voice: get many returns one item per voice, up to the limit', async () => {
	const ctx = context({
		params: { resource: 'voice', operation: 'getAll', returnAll: false, limit: 2, filters: { language: 'ig' } },
		responses: [{ body: [{ voice_id: 'a' }, { voice_id: 'b' }, { voice_id: 'c' }], headers: {} }],
	});
	const [out] = await node.execute.call(ctx);
	assert.deepEqual(ctx.calls[0].options.qs, { language: 'ig' });
	assert.deepEqual(out.map((o) => o.json.voice_id), ['a', 'b']);
});

test('voice: clone needs the speaker\'s permission', async () => {
	const ctx = context({
		params: { resource: 'voice', operation: 'clone', name: 'Me', language: 'yo', binaryPropertyName: 'data', rightsConfirmed: false, options: {} },
		responses: [],
	});
	await assert.rejects(node.execute.call(ctx), /permission/);
	assert.equal(ctx.calls.length, 0);
});

test('voice: clone uploads the clip', async () => {
	const ctx = context({
		params: { resource: 'voice', operation: 'clone', name: 'Me', language: 'yo', binaryPropertyName: 'data', rightsConfirmed: true, options: {} },
		responses: [{ body: { id: 'v_1', name: 'Me' }, headers: {} }],
		binary: { meta: { fileName: 'me.wav', mimeType: 'audio/wav' }, data: Buffer.from([9]) },
	});
	const [[out]] = await node.execute.call(ctx);
	const body = ctx.calls[0].options.body.toString();
	assert.match(body, /name="rights_confirmed"\r\n\r\ntrue/);
	assert.match(body, /filename="me.wav"/);
	assert.equal(out.json.id, 'v_1');
});

test('document: extract text from a URL', async () => {
	const ctx = context({
		params: { resource: 'document', operation: 'extractText', source: 'url', url: 'https://example.com/a' },
		responses: [{ body: { text: 'Hello' }, headers: {} }],
	});
	const [[out]] = await node.execute.call(ctx);
	assert.match(ctx.calls[0].options.body.toString(), /name="url"\r\n\r\nhttps:\/\/example.com\/a/);
	assert.equal(out.json.text, 'Hello');
});

test('API errors carry the API message and code', async () => {
	const err = Object.assign(new Error('Request failed with status code 403'), {
		httpCode: '403',
		response: { status: 403, body: { detail: { code: 'usage_limit_reached', message: 'Monthly allowance used up' } } },
	});
	const ctx = context({
		params: { resource: 'translation', operation: 'translate', text: 'x', sourceLanguage: 'en', targetLanguage: 'yo' },
		responses: [err],
	});
	await assert.rejects(node.execute.call(ctx), (e) => {
		assert.match(e.message, /Monthly allowance used up/);
		return true;
	});
});

test('continue on fail keeps going', async () => {
	const ctx = context({
		params: { resource: 'translation', operation: 'translate', text: 'x', sourceLanguage: 'en', targetLanguage: 'yo' },
		responses: [new Error('boom')],
		continueOnFail: true,
	});
	const [[out]] = await node.execute.call(ctx);
	assert.ok(out.json.error);
});

test('voice list for the dropdown follows the language', async () => {
	const ctx = context({
		params: { language: 'ha' },
		responses: [{ body: [{ voice_id: 'maryam', name: 'Maryam', type: 'builtin', gender: 'female' }, { voice_id: 'v9', name: 'Uncle', type: 'cloned' }], headers: {} }],
	});
	const options = await node.methods.loadOptions.getVoices.call(ctx);
	assert.deepEqual(ctx.calls[0].options.qs, { language: 'ha' });
	assert.deepEqual(options.map((o) => o.name), ['Default Voice', 'Maryam', 'Uncle (cloned)']);
});
