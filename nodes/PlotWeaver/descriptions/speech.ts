import type { INodeProperties } from 'n8n-workflow';

const show = { resource: ['speech'], operation: ['generate'] };

export const speechOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['speech'] } },
		options: [
			{
				name: 'Generate',
				value: 'generate',
				description: 'Turn text into natural speech, as a WAV file',
				action: 'Generate speech',
			},
		],
		default: 'generate',
	},
];

export const speechFields: INodeProperties[] = [
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: { show },
		description:
			'What to say. Write Yorùbá with full tone marks, Igbo with its dotted letters and Hausa with its hooked letters. Numbers, money and dates are read as words.',
	},
	{
		displayName: 'Language Name or ID',
		name: 'language',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getSpeechLanguages' },
		required: true,
		default: 'yo',
		displayOptions: { show },
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		hint: 'The language of the text. In an expression, use a code such as yo, ha, ig, pcm, en or sw.',
	},
	{
		displayName: 'Voice Name or ID',
		name: 'voiceId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getVoices', loadOptionsDependsOn: ['language'] },
		default: '',
		displayOptions: { show },
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		hint: "A built-in voice or one of your cloned voices. Leave empty for the language's default voice.",
	},
	{
		displayName: 'Put Output File in Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		displayOptions: { show },
		hint: 'The name of the output binary field to put the audio in',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show },
		options: [
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: 'speech.wav',
			},
			{
				displayName: 'Mode',
				name: 'mode',
				type: 'options',
				options: [
					{ name: 'Quality', value: 'quality' },
					{ name: 'Speed', value: 'speed' },
				],
				default: 'quality',
				description: 'Whether to favour the most natural audio or the fastest response',
			},
			{
				displayName: 'Model',
				name: 'model',
				type: 'options',
				options: [
					{ name: 'Automatic', value: '' },
					{ name: 'STORM Ensemble 3.0', value: 'storm-ensemble' },
					{ name: 'STORM Gust 1.0', value: 'storm-gust' },
					{ name: 'STORM V1.5', value: 'storm-v1' },
					{ name: 'STORM V3', value: 'storm-v3' },
				],
				default: '',
				description: 'Normally the API picks the right model for the language and voice',
			},
			{
				displayName: 'Read Numbers as Words',
				name: 'normalize',
				type: 'boolean',
				default: true,
				description: 'Whether to write numbers, money and dates as words before speaking',
			},
		],
	},
];
