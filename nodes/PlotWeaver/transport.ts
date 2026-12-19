import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const BASE_URL = 'https://api.plotweaver.app/v1';
const CLIENT = 'n8n-nodes-plotweaver/0.1.0';

export interface FilePart {
	data: Buffer;
	fileName: string;
	mimeType: string;
}

/** A multipart/form-data body built by hand, so the package needs no dependencies. */
export function multipart(
	fields: Record<string, string | number | boolean | undefined>,
	files: Record<string, FilePart | undefined> = {},
): { body: Buffer; contentType: string } {
	const boundary = `----PlotWeaverN8n${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
	const chunks: Buffer[] = [];
	const quote = (s: string) => s.replace(/["\r\n]/g, '_');
	for (const [name, value] of Object.entries(fields)) {
		if (value === undefined || value === '') continue;
		chunks.push(
			Buffer.from(
				`--${boundary}\r\nContent-Disposition: form-data; name="${quote(name)}"\r\n\r\n${String(value)}\r\n`,
			),
		);
	}
	for (const [name, file] of Object.entries(files)) {
		if (!file) continue;
		chunks.push(
			Buffer.from(
				`--${boundary}\r\nContent-Disposition: form-data; name="${quote(name)}"; filename="${quote(file.fileName)}"\r\n` +
					`Content-Type: ${file.mimeType || 'application/octet-stream'}\r\n\r\n`,
			),
			file.data,
			Buffer.from('\r\n'),
		);
	}
	chunks.push(Buffer.from(`--${boundary}--\r\n`));
	return { body: Buffer.concat(chunks), contentType: `multipart/form-data; boundary=${boundary}` };
}

export interface ApiRequest {
	method: IHttpRequestMethods;
	path: string;
	qs?: IDataObject;
	json?: IDataObject;
	form?: { body: Buffer; contentType: string };
	binaryResponse?: boolean;
	timeout?: number;
}

export interface ApiResponse {
	body: unknown;
	headers: Record<string, string>;
}

/** Turn the API's error body ({ detail: "..." } or { detail: { code, message } }) into a readable message. */
function describeError(error: JsonObject): { message?: string; description?: string } {
	const response = (error.response ?? {}) as JsonObject;
	let body = (response.body ??
		response.data ??
		(error.cause as JsonObject | undefined)?.response) as unknown;
	if (Buffer.isBuffer(body)) body = body.toString('utf8');
	if (typeof body === 'string') {
		const text: string = body;
		try {
			body = JSON.parse(text);
		} catch {
			return { message: text || undefined };
		}
	}
	const detail = (body as JsonObject | undefined)?.detail as unknown;
	if (typeof detail === 'string') return { message: detail };
	if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
		const d = detail as JsonObject;
		return {
			message: String(d.message ?? d.detail ?? 'The PlotWeaver API refused the request'),
			description: d.code ? `Error code: ${String(d.code)}` : undefined,
		};
	}
	if (Array.isArray(detail)) {
		return {
			message: detail.map((d) => String((d as JsonObject).msg ?? JSON.stringify(d))).join('; '),
		};
	}
	return {};
}

export async function apiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	req: ApiRequest,
): Promise<ApiResponse> {
	const options: IHttpRequestOptions = {
		method: req.method,
		url: `${BASE_URL}${req.path}`,
		qs: req.qs,
		headers: { 'X-PlotWeaver-Client': CLIENT },
		returnFullResponse: true,
		timeout: req.timeout ?? 300_000,
	};
	if (req.form) {
		options.body = req.form.body;
		options.headers = { ...options.headers, 'Content-Type': req.form.contentType };
	} else if (req.json) {
		options.body = req.json;
		options.json = true;
	}
	if (req.binaryResponse) options.encoding = 'arraybuffer';
	else options.json = true;
	try {
		const res = (await this.helpers.httpRequestWithAuthentication.call(
			this,
			'plotWeaverApi',
			options,
		)) as {
			body: unknown;
			headers: Record<string, string>;
		};
		return { body: res.body, headers: res.headers ?? {} };
	} catch (error) {
		const { message, description } = describeError(error as JsonObject);
		throw new NodeApiError(this.getNode(), error as JsonObject, { message, description });
	}
}
