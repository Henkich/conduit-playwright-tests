import { readFileSync } from 'fs';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { parse } from 'yaml';

const spec = parse(readFileSync('docs/realworld-openapi.yml', 'utf8'));

const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema(spec, 'spec');

export function validateSchema(name: string, data: unknown) {
  ajv.validate(`spec#/components/schemas/${name}`, data);
  return (ajv.errors ?? []).map((e) => `${e.instancePath} ${e.message}`);
}
