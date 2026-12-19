import type { INodeProperties } from 'n8n-workflow';

const show = { resource: ['transcription'], operation: ['transcribe'] };

export const transcriptionOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['transcription'] } },
		options: [
			{
				name: 'Transcribe',
				value: 'transcribe',
				description: 'Turn a recording or video into text',
				action: 'Transcribe audio',
			},
		],
		default: 'transcribe',
	},
];

export const transcriptionFields: INodeProperties[] = [
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		displayOptions: { show },
		hint: 'The name of the input binary field holding the recording or video',
	},
	{
		displayName: 'Output',
		name: 'output',
		type: 'options',
		options: [
			{
				name: 'Transcript',
				value: 'json',
				description: 'The text, the languages heard and, if asked, timed segments',
			},
			{ name: 'SRT Subtitles', value: 'srt', description: 'An SRT subtitle file' },
			{ name: 'WebVTT Subtitles', value: 'vtt', description: 'A WebVTT subtitle file' },
		],
		default: 'json',
		displayOptions: { show },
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
				displayName: 'Domain',
				name: 'domain',
				type: 'options',
				options: [
					{ name: 'General', value: '' },
					{ name: 'Medical', value: 'medical' },
				],
				default: '',
				description: 'Medical adds drug names and prescription short forms',
			},
			{
				displayName: 'Format',
				name: 'format',
				type: 'options',
				options: [
					{ name: 'Smart', value: 'smart', description: 'Numbers, money and dates as digits' },
					{ name: 'Verbatim', value: 'verbatim', description: 'Every word as said' },
				],
				default: 'smart',
			},
			{
				displayName: 'Key Terms',
				name: 'keyterms',
				type: 'string',
				default: '',
				placeholder: 'Coartem, Lonart|lo nat',
				description:
					'Names and specialist words the audio may contain, separated by commas. Add how a term sounds after a |.',
			},
			{
				displayName: 'Language',
				name: 'language',
				type: 'string',
				default: '',
				placeholder: 'sw',
				description:
					'Only for the beta languages such as sw, zu or am. Yorùbá, Hausa, Igbo, Pidgin, English and speech that mixes them are detected.',
			},
			{
				displayName: 'Timestamps',
				name: 'timestamps',
				type: 'boolean',
				default: false,
				description: 'Whether to return timed segments, cut at pauses',
			},
		],
	},
];
