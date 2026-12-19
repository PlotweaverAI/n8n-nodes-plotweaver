import type { INodeProperties } from 'n8n-workflow';

export const voiceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['voice'] } },
		options: [
			{
				name: 'Clone',
				value: 'clone',
				description: 'Make a voice from 5 to 10 seconds of one person, with their permission',
				action: 'Clone a voice',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List built-in and cloned voices',
				action: 'Get many voices',
			},
		],
		default: 'getAll',
	},
];

const clone = { resource: ['voice'], operation: ['clone'] };
const getAll = { resource: ['voice'], operation: ['getAll'] };

export const voiceFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: clone },
		description: 'A name for the new voice',
	},
	{
		displayName: 'Language',
		name: 'language',
		type: 'string',
		required: true,
		default: 'yo',
		displayOptions: { show: clone },
		description: 'The language spoken in the clip, as a code such as yo, ha, ig, pcm or en',
	},
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		displayOptions: { show: clone },
		hint: 'The name of the input binary field holding the clip: 5 to 10 seconds of one person in a quiet room',
	},
	{
		displayName: "I Have the Speaker's Permission",
		name: 'rightsConfirmed',
		type: 'boolean',
		required: true,
		default: false,
		displayOptions: { show: clone },
		description:
			"Whether you confirm this is your voice or you have the speaker's permission to clone it. Cloning is refused without it.",
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: clone },
		options: [
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Reference Text',
				name: 'referenceText',
				type: 'string',
				default: '',
				description: 'The exact words spoken in the clip. Required for languages outside Nigeria.',
			},
		],
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: { show: getAll },
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: { show: { ...getAll, returnAll: [false] } },
		description: 'Max number of results to return',
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: getAll },
		options: [
			{
				displayName: 'Language',
				name: 'language',
				type: 'string',
				default: '',
				placeholder: 'yo',
				description: 'Only voices that can speak this language, native speakers first',
			},
			{
				displayName: 'Type',
				name: 'type',
				type: 'options',
				options: [
					{ name: 'Built-In', value: 'builtin' },
					{ name: 'Cloned', value: 'cloned' },
				],
				default: 'builtin',
			},
		],
	},
];
