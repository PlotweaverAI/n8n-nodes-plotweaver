import type { INodeProperties } from 'n8n-workflow';

const show = { resource: ['translation'], operation: ['translate'] };
const languages = [
	{ name: 'English', value: 'en' },
	{ name: 'Hausa', value: 'ha' },
	{ name: 'Igbo', value: 'ig' },
	{ name: 'Nigerian Pidgin', value: 'pcm' },
	{ name: 'Yorùbá', value: 'yo' },
];

export const translationOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['translation'] } },
		options: [
			{
				name: 'Translate',
				value: 'translate',
				description: 'Translate between English, Yorùbá, Hausa, Igbo and Nigerian Pidgin',
				action: 'Translate text',
			},
		],
		default: 'translate',
	},
];

export const translationFields: INodeProperties[] = [
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: { show },
		description: 'Up to 2,000 characters. Send whole sentences.',
	},
	{
		displayName: 'From',
		name: 'sourceLanguage',
		type: 'options',
		options: languages,
		required: true,
		default: 'en',
		displayOptions: { show },
	},
	{
		displayName: 'To',
		name: 'targetLanguage',
		type: 'options',
		options: languages,
		required: true,
		default: 'yo',
		displayOptions: { show },
	},
];
