import { isObject } from '../../_helpers/object';

export type Decoder<T> = (value: unknown, path: string) => T

export class ObjectReader<K extends string = string> {
  readonly #data: Record<string, unknown>
  readonly #read = new Set<string>()
  readonly path: string

  constructor(value: unknown, path: string) {
    if (!isObject(value)) {
      panic(path, `expected an object`)
    }
    this.#data = value;
    this.path = path;
  }

  #markRead (key: K): void {
    // if (this.#read.has(key)) {
    //   return
    // }
    this.#read.add(key)
    console.debug(`ObjectReader: read ${key} in ${this.path}`)
  }

  has(key: string): boolean {
    return Object.hasOwn(this.#data, key) && this.#data[key] !== undefined
  }

  required<T>(key: K, decode: Decoder<T>): T {
    this.#markRead(key)
    return decode(Object.hasOwn(this.#data, key) ? this.#data[key] : undefined, `${this.path}.${key}`)
  }

  optional<T>(key: K, decode: Decoder<T>): T | undefined {
    this.#markRead(key)
    return this.has(key) ? this.required(key, decode) : undefined
  }

  array<T> (key: K, decode: Decoder<T>): T[] {
    return this.optional(key, array(decode)) ?? []
  }
}


export function object<T, K extends string = string>(decode: (reader: ObjectReader<K>) => T): Decoder<T> {
  return (value, path) => {
    const reader = new ObjectReader<K>(value, path)
    return decode(reader)
  }
}

export function string(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    panic(path, `expected string`)
  }
  return value
}

export function boolean(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') {
    panic(path, `expected boolean`)
  }
  return value
}

export function enumeration<T>(mapping: Record<string, T>): Decoder<T> {
  return (value: unknown, path: string): T => {
    const result = Object.values(mapping).find(item => item === value)
    if (result === undefined) {
      panic(path, `unsupported value`)
    }
    return result;
  }
}

export function integer(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    panic(path, `expected integer`)
  }
  return value
}

export function array<T>(decode: Decoder<T>): Decoder<T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) {
      panic(path, `expected array`)
    }
    return value.map((item: unknown, index: number) => decode(item, `${path}[${index}]`))
  }
}

export function date(value: unknown, path: string): Date {
  const result = new Date(string(value, path))
  if (Number.isNaN(result.getTime())) {
    panic(path, `invalid date`)
  }
  return result
}

export function panic(path: string, msg: string): never {
  throw new TypeError(`${path}: ${msg}`)
}
