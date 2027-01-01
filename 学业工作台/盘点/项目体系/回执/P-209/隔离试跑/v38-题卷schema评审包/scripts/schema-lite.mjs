const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const typeOf = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (Number.isInteger(v)) return 'integer';
  return typeof v;
};

const matchesType = (value, type) => {
  const actual = typeOf(value);
  if (type === 'number') return actual === 'number' || actual === 'integer';
  return actual === type;
};

const deepEqual = (a, b) => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isObject(a) && isObject(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
};

const escapePointer = (s) => s.replace(/~/g, '~0').replace(/\//g, '~1');

const resolvePointer = (root, ref) => {
  if (!ref.startsWith('#/')) throw new Error(`unsupported $ref: ${ref}`);
  return ref.slice(2).split('/').reduce((node, raw) => {
    const key = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    return node[key];
  }, root);
};

export function validateJsonSchema(rootSchema, data) {
  const errors = [];
  const push = (keyword, path, message) => errors.push({ code: `SCHEMA_${keyword}`, path, message });

  const visit = (schema, value, path) => {
    if (schema === true || schema === undefined) return;
    if (schema === false) {
      push('FALSE', path, 'schema is false');
      return;
    }
    if (schema.$ref) {
      visit(resolvePointer(rootSchema, schema.$ref), value, path);
      return;
    }
    if (schema.const !== undefined && !deepEqual(value, schema.const)) {
      push('CONST', path, `expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
    }
    if (schema.enum && !schema.enum.some((v) => deepEqual(value, v))) {
      push('ENUM', path, `value ${JSON.stringify(value)} not in enum ${JSON.stringify(schema.enum)}`);
    }
    if (schema.oneOf) {
      let matched = 0;
      for (const sub of schema.oneOf) {
        const probe = [];
        const before = errors.length;
        visit(sub, value, path);
        if (errors.length === before) matched += 1;
        else {
          probe.push(...errors.splice(before));
        }
      }
      if (matched !== 1) push('ONE_OF', path, `oneOf matched ${matched} branches`);
    }
    if (schema.anyOf) {
      let matched = 0;
      for (const sub of schema.anyOf) {
        const before = errors.length;
        visit(sub, value, path);
        if (errors.length === before) matched += 1;
        else errors.splice(before);
      }
      if (matched === 0) push('ANY_OF', path, 'anyOf matched 0 branches');
    }
    if (schema.allOf) {
      for (const sub of schema.allOf) visit(sub, value, path);
    }
    if (schema.type) {
      const types = Array.isArray(schema.type) ? schema.type : [schema.type];
      if (!types.some((t) => matchesType(value, t))) {
        push('TYPE', path, `expected type ${types.join('|')}, got ${typeOf(value)}`);
        return;
      }
    }
    if (Array.isArray(value)) {
      if (schema.minItems !== undefined && value.length < schema.minItems) {
        push('MIN_ITEMS', path, `array length ${value.length} < ${schema.minItems}`);
      }
      if (schema.maxItems !== undefined && value.length > schema.maxItems) {
        push('MAX_ITEMS', path, `array length ${value.length} > ${schema.maxItems}`);
      }
      if (schema.uniqueItems) {
        for (let i = 0; i < value.length; i += 1) {
          for (let j = i + 1; j < value.length; j += 1) {
            if (deepEqual(value[i], value[j])) {
              push('UNIQUE_ITEMS', `${path}/${i}`, `duplicate array item with index ${j}`);
            }
          }
        }
      }
      if (schema.items) {
        value.forEach((item, i) => visit(schema.items, item, `${path}/${i}`));
      }
      return;
    }
    if (isObject(value)) {
      const keys = Object.keys(value);
      if (schema.minProperties !== undefined && keys.length < schema.minProperties) {
        push('MIN_PROPERTIES', path, `object keys ${keys.length} < ${schema.minProperties}`);
      }
      if (schema.required) {
        for (const key of schema.required) {
          if (!Object.prototype.hasOwnProperty.call(value, key)) {
            push('REQUIRED', path, `missing required key ${key}`);
          }
        }
      }
      if (schema.propertyNames) {
        for (const key of keys) {
          const before = errors.length;
          visit(schema.propertyNames, key, `${path}/${escapePointer(key)}#name`);
          if (errors.length > before) {
            errors.splice(before);
            push('PROPERTY_NAMES', `${path}/${escapePointer(key)}`, `property name ${key} failed propertyNames`);
          }
        }
      }
      const props = schema.properties || {};
      for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(props, key)) {
          visit(props[key], value[key], `${path}/${escapePointer(key)}`);
        }
      }
      const patterns = Object.keys(schema.patternProperties || {});
      for (const key of keys) {
        let matchedPattern = false;
        for (const pat of patterns) {
          if (new RegExp(pat).test(key)) {
            matchedPattern = true;
            if (!Object.prototype.hasOwnProperty.call(props, key)) {
              visit(schema.patternProperties[pat], value[key], `${path}/${escapePointer(key)}`);
            }
          }
        }
        if (Object.prototype.hasOwnProperty.call(props, key) || matchedPattern) continue;
        if (schema.additionalProperties === false) {
          push('ADDITIONAL_PROPERTIES', path, `unexpected key ${key}`);
        } else if (isObject(schema.additionalProperties)) {
          visit(schema.additionalProperties, value[key], `${path}/${escapePointer(key)}`);
        }
      }
      return;
    }
    if (typeof value === 'string') {
      if (schema.minLength !== undefined && value.length < schema.minLength) {
        push('MIN_LENGTH', path, `string length ${value.length} < ${schema.minLength}`);
      }
      if (schema.maxLength !== undefined && value.length > schema.maxLength) {
        push('MAX_LENGTH', path, `string length ${value.length} > ${schema.maxLength}`);
      }
      if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
        push('PATTERN', path, `string ${JSON.stringify(value.slice(0, 40))} does not match ${schema.pattern}`);
      }
    }
    if (typeof value === 'number') {
      if (schema.minimum !== undefined && value < schema.minimum) {
        push('MINIMUM', path, `${value} < ${schema.minimum}`);
      }
      if (schema.maximum !== undefined && value > schema.maximum) {
        push('MAXIMUM', path, `${value} > ${schema.maximum}`);
      }
    }
  };

  visit(rootSchema, data, '');
  return errors;
}
