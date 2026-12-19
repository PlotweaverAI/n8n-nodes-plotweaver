import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PlotWeaverApi implements ICredentialType {
	name = 'plotWeaverApi';

	displayName = 'PlotWeaver API';

	icon: Icon = { light: 'file:../icons/plotweaver.svg', dark: 'file:../icons/plotweaver.dark.svg' };

	documentationUrl =
		'https://github.com/PlotweaverAI/n8n-nodes-plotweaver?tab=readme-ov-file#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create a key in the PlotWeaver app under API Keys. It starts with pw_prod_.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.plotweaver.app/v1',
			url: '/voices',
			qs: { type: 'cloned' },
			method: 'GET',
		},
	};
}
