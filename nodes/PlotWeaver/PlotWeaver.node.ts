import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { documentFields, documentOperations } from './descriptions/document';
import { speechFields, speechOperations } from './descriptions/speech';
import { transcriptionFields, transcriptionOperations } from './descriptions/transcription';
import { translationFields, translationOperations } from './descriptions/translation';
import { voiceFields, voiceOperations } from './descriptions/voice';
import { apiRequest, type FilePart, multipart } from './transport';

/** Read a binary field of an input item as an upload. */
async function binaryFile(this: IExecuteFunctions, i: number, field: string): Promise<FilePart> {
	const meta = this.helpers.assertBinaryData(i, field);
	const data = await this.helpers.getBinaryDataBuffer(i, field);
	return {
		data,
		fileName: meta.fileName ?? `${field}.${meta.fileExtension ?? 'bin'}`,
		mimeType: meta.mimeType ?? 'application/octet-stream',
	};
}

/** Key terms typed as "Coartem, Lonart|lo nat", sent as the JSON list the API expects. */
function keytermList(text: string): string | undefined {
	const terms = text
		.split(',')
		.map((t) => t.trim())
		.filter(Boolean);
	return terms.length ? JSON.stringify(terms) : undefined;
}

export class PlotWeaver implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PlotWeaver',
		name: 'plotWeaver',
		icon: { light: 'file:plotweaver.svg', dark: 'file:plotweaver.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Speech AI for African languages: text to speech, speech to text, voice cloning and translation',
		defaults: { name: 'PlotWeaver' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'plotWeaverApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Document', value: 'document' },
					{ name: 'Speech', value: 'speech' },
					{ name: 'Transcription', value: 'transcription' },
					{ name: 'Translation', value: 'translation' },
					{ name: 'Voice', value: 'voice' },
				],
				default: 'speech',
			},
			...speechOperations,
			...speechFields,
			...transcriptionOperations,
			...transcriptionFields,
			...translationOperations,
			...translationFields,
			...voiceOperations,
			...voiceFields,
			...documentOperations,
			...documentFields,
		],
	};

	methods = {
		loadOptions: {
			async getSpeechLanguages(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const { body } = await apiRequest.call(this, {
					method: 'GET',
					path: '/languages',
					qs: { service: 'tts' },
				});
				return (body as Array<{ code: string; name: string }>)
					.map((l) => ({ name: l.name, value: l.code }))
					.sort((a, b) => a.name.localeCompare(b.name));
			},

			async getVoices(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const language = this.getCurrentNodeParameter('language') as string | undefined;
				const { body } = await apiRequest.call(this, {
					method: 'GET',
					path: '/voices',
					qs: language && !language.startsWith('=') ? { language } : {},
				});
				const voices = (
					body as Array<{ voice_id: string; name: string; type: string; gender?: string }>
				).map((v) => ({
					name: v.type === 'cloned' ? `${v.name} (cloned)` : v.name,
					value: v.voice_id,
					description: v.gender ?? undefined,
				}));
				return [{ name: 'Default Voice', value: '' }, ...voices];
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;

				if (resource === 'speech' && operation === 'generate') {
					const options = this.getNodeParameter('options', i, {}) as IDataObject;
					const json: IDataObject = {
						text: this.getNodeParameter('text', i) as string,
						language: this.getNodeParameter('language', i) as string,
					};
					const voiceId = this.getNodeParameter('voiceId', i, '') as string;
					if (voiceId) json.voice_id = voiceId;
					if (options.model) json.model = options.model;
					if (options.mode) json.mode = options.mode;
					if (options.normalize === false) json.normalize = false;
					const { body, headers } = await apiRequest.call(this, {
						method: 'POST',
						path: '/speech',
						json,
						binaryResponse: true,
					});
					const field = this.getNodeParameter('binaryPropertyName', i) as string;
					const binary = await this.helpers.prepareBinaryData(
						Buffer.from(body as ArrayBuffer),
						(options.fileName as string) || 'speech.wav',
						'audio/wav',
					);
					returnData.push({
						json: {
							model: headers['x-model'],
							voice: headers['x-voice'],
							language: headers['x-language'],
							characters: headers['x-characters'] ? Number(headers['x-characters']) : undefined,
							requestId: headers['x-request-id'],
						},
						binary: { [field]: binary },
						pairedItem: { item: i },
					});
					continue;
				}

				if (resource === 'transcription' && operation === 'transcribe') {
					const field = this.getNodeParameter('binaryPropertyName', i) as string;
					const output = this.getNodeParameter('output', i) as string;
					const options = this.getNodeParameter('options', i, {}) as IDataObject;
					const file = await binaryFile.call(this, i, field);
					const subtitles = output === 'srt' || output === 'vtt';
					const form = multipart(
						{
							language: (options.language as string) || undefined,
							timestamps: subtitles || options.timestamps ? 'segment' : undefined,
							response_format: subtitles ? output : undefined,
							keyterms: keytermList((options.keyterms as string) ?? ''),
							domain: (options.domain as string) || undefined,
							format: subtitles ? undefined : (options.format as string) || undefined,
						},
						{ file },
					);
					const { body } = await apiRequest.call(this, {
						method: 'POST',
						path: '/transcriptions',
						form,
						binaryResponse: subtitles,
						timeout: 1_800_000,
					});
					if (subtitles) {
						const text = Buffer.from(body as ArrayBuffer);
						const base = file.fileName.replace(/\.[^.]+$/, '') || 'subtitles';
						const binary = await this.helpers.prepareBinaryData(
							text,
							`${base}.${output}`,
							output === 'srt' ? 'application/x-subrip' : 'text/vtt',
						);
						returnData.push({
							json: { subtitles: text.toString('utf8') },
							binary: { [field]: binary },
							pairedItem: { item: i },
						});
					} else {
						returnData.push({ json: body as IDataObject, pairedItem: { item: i } });
					}
					continue;
				}

				if (resource === 'translation' && operation === 'translate') {
					const { body } = await apiRequest.call(this, {
						method: 'POST',
						path: '/translations',
						json: {
							text: this.getNodeParameter('text', i) as string,
							source_language: this.getNodeParameter('sourceLanguage', i) as string,
							target_language: this.getNodeParameter('targetLanguage', i) as string,
						},
					});
					returnData.push({ json: body as IDataObject, pairedItem: { item: i } });
					continue;
				}

				if (resource === 'voice' && operation === 'getAll') {
					const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
					const returnAll = this.getNodeParameter('returnAll', i) as boolean;
					const qs: IDataObject = {};
					if (filters.language) qs.language = filters.language;
					if (filters.type) qs.type = filters.type;
					const { body } = await apiRequest.call(this, { method: 'GET', path: '/voices', qs });
					let voices = body as IDataObject[];
					if (!returnAll) voices = voices.slice(0, this.getNodeParameter('limit', i) as number);
					returnData.push(...voices.map((v) => ({ json: v, pairedItem: { item: i } })));
					continue;
				}

				if (resource === 'voice' && operation === 'clone') {
					if (!this.getNodeParameter('rightsConfirmed', i)) {
						throw new NodeOperationError(
							this.getNode(),
							"Confirm you have the speaker's permission before cloning a voice",
							{ itemIndex: i },
						);
					}
					const options = this.getNodeParameter('options', i, {}) as IDataObject;
					const file = await binaryFile.call(
						this,
						i,
						this.getNodeParameter('binaryPropertyName', i) as string,
					);
					const form = multipart(
						{
							name: this.getNodeParameter('name', i) as string,
							language: this.getNodeParameter('language', i) as string,
							reference_text: (options.referenceText as string) || undefined,
							description: (options.description as string) || undefined,
							rights_confirmed: 'true',
						},
						{ file },
					);
					const { body } = await apiRequest.call(this, { method: 'POST', path: '/voices', form });
					returnData.push({ json: body as IDataObject, pairedItem: { item: i } });
					continue;
				}

				if (resource === 'document' && operation === 'extractText') {
					const source = this.getNodeParameter('source', i) as string;
					const form =
						source === 'url'
							? multipart({ url: this.getNodeParameter('url', i) as string })
							: multipart(
									{},
									{
										file: await binaryFile.call(
											this,
											i,
											this.getNodeParameter('binaryPropertyName', i) as string,
										),
									},
								);
					const { body } = await apiRequest.call(this, {
						method: 'POST',
						path: '/documents/text',
						form,
					});
					returnData.push({ json: body as IDataObject, pairedItem: { item: i } });
					continue;
				}

				throw new NodeOperationError(
					this.getNode(),
					`Unknown operation: ${resource} ${operation}`,
					{
						itemIndex: i,
					},
				);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if ((error as { context?: IDataObject }).context) {
					(error as { context: IDataObject }).context.itemIndex = i;
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
