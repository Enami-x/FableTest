// Zero-dependency JSON Schema validator — supports only the subset used by this
// project's schemas so the pipeline verifies with plain `node`, no npm install.
// Supported keywords: type, const, enum, enumFromVocab, required, properties,
// additionalProperties (boolean), items, minItems, minimum, pattern, format
// (date | date-time, loose). Swap for ajv if the schemas ever outgrow this.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";
import { enumFor } from "./vocab.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIR = join(__dirname, "..", "..", "schemas");

const schemaCache = new Map();

export function loadSchema(name) {
  const key = name.replace(/\.schema\.json$/, "");
  if (schemaCache.has(key)) return schemaCache.get(key);
  const schema = JSON.parse(readFileSync(join(SCHEMA_DIR, `${key}.schema.json`), "utf8"));
  schemaCache.set(key, schema);
  return schema;
}

export function listSchemas() {
  return readdirSync(SCHEMA_DIR)
    .filter((f) => f.endsWith(".schema.json"))
    .map((f) => basename(f, ".schema.json"));
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/;

function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (Number.isInteger(v)) return "integer";
  return typeof v; // string | number | boolean | object
}

function typeMatches(value, type) {
  const actual = typeOf(value);
  if (type === "number") return actual === "number" || actual === "integer";
  if (type === "integer") return actual === "integer";
  return actual === type;
}

function validateNode(value, schema, path, errors) {
  // type
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(value, t))) {
      errors.push(`${path}: expected type ${types.join("|")}, got ${typeOf(value)}`);
      return; // further checks are unreliable on wrong type
    }
  }

  // const
  if (schema.const !== undefined && value !== schema.const) {
    errors.push(`${path}: expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
  }

  // enum / enumFromVocab
  const enumVals = schema.enumFromVocab ? enumFor(schema.enumFromVocab) : schema.enum;
  if (enumVals && !enumVals.includes(value)) {
    errors.push(`${path}: ${JSON.stringify(value)} not in [${enumVals.join(", ")}]`);
  }

  // string checks
  if (typeOf(value) === "string") {
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(`${path}: "${value}" does not match /${schema.pattern}/`);
    }
    if (schema.format === "date" && !DATE.test(value)) {
      errors.push(`${path}: "${value}" is not a date (YYYY-MM-DD)`);
    }
    if (schema.format === "date-time" && !DATE_TIME.test(value)) {
      errors.push(`${path}: "${value}" is not an ISO date-time`);
    }
  }

  // number checks
  if ((typeOf(value) === "number" || typeOf(value) === "integer") && schema.minimum !== undefined) {
    if (value < schema.minimum) errors.push(`${path}: ${value} < minimum ${schema.minimum}`);
  }

  // object checks
  if (typeOf(value) === "object") {
    if (Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (!(key in value)) errors.push(`${path}: missing required property "${key}"`);
      }
    }
    const props = schema.properties || {};
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(key in props)) errors.push(`${path}: unexpected property "${key}" (additionalProperties: false)`);
      }
    }
    for (const [key, subschema] of Object.entries(props)) {
      if (key in value) validateNode(value[key], subschema, `${path}.${key}`, errors);
    }
  }

  // array checks
  if (typeOf(value) === "array") {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(`${path}: array length ${value.length} < minItems ${schema.minItems}`);
    }
    if (schema.items) {
      value.forEach((item, i) => validateNode(item, schema.items, `${path}[${i}]`, errors));
    }
  }
}

export function validate(value, schemaName) {
  const schema = typeof schemaName === "string" ? loadSchema(schemaName) : schemaName;
  const errors = [];
  validateNode(value, schema, schema.title || "root", errors);
  return { valid: errors.length === 0, errors };
}
