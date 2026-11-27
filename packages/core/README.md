# @quaesitor-textus/core

Text search and highlighting for React.

## Installation

```bash
npm install @quaesitor-textus/core
```

Requires React ≥ 18.

## Basic usage

```tsx
import {
  WithSearch,
  SearchInput,
  useSearchContext,
  useFilterFunction,
  HighlightedText,
} from '@quaesitor-textus/core'

const items = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry']

const FilteredList = () => {
  const { hasPatterns } = useSearchContext()
  const filterFunction = useFilterFunction()
  const results = items.filter(filterFunction)
  return (
    <ul>
      {results.map(item => (
        <li key={item}>
          <HighlightedText text={item} />
        </li>
      ))}
    </ul>
  )
}

export const App = () => (
  <WithSearch>
    <SearchInput placeholder="Search…" />
    <FilteredList />
  </WithSearch>
)
```

`WithSearch` owns the search state and makes it available to the tree. `SearchInput` reads and updates the query. `useFilterFunction()` returns a filter predicate to pass to `Array.filter`. `HighlightedText` highlights matches from the active search automatically.

## Multi-field search

Each `WithSearch` takes a `name` and a `field` — the dot-notation path to the property to search on each item. Use `fields` to search multiple properties of the same item within one context. Nest `WithSearch` providers to search across independent fields with separate inputs.

```tsx
import {
  WithSearch,
  SearchInput,
  useFilterFunction,
  HighlightedText,
} from '@quaesitor-textus/core'

interface Book { author: string; title: string }

const books: Book[] = [
  { author: 'Jane Austen', title: 'Pride and Prejudice' },
  { author: 'Leo Tolstoy', title: 'Anna Karenina' },
]

const BookList = () => {
  const filterFunction = useFilterFunction()
  return (
    <ul>
      {books.filter(filterFunction).map((book, i) => (
        <li key={i}>
          <HighlightedText text={book.author} searchNames="author" />
          {' — '}
          <HighlightedText text={book.title} searchNames="title" />
        </li>
      ))}
    </ul>
  )
}

export const App = () => (
  <WithSearch field="author">
    <WithSearch field="title">
      <SearchInput name="author" placeholder="Search author…" />
      <SearchInput name="title" placeholder="Search title…" />
      <BookList />
    </WithSearch>
  </WithSearch>
)
```

`useFilterFunction()` defaults to AND mode — an item must match every active search field. Pass `'OR'` to match any:

```tsx
const filterFunction = useFilterFunction('OR')
```

## Field path syntax

`field` (or each entry in `fields`) is a dot-notation path evaluated against each item:

| Path | Resolves to |
|------|-------------|
| `"$"` | The item itself (default when no `field`/`fields` given) |
| `"name"` | `item.name` |
| `"metadata.title"` | `item.metadata.title` |

Arrays at any point in the path are flattened: all leaf string values are collected and joined. Non-string primitives (numbers, booleans) are coerced via `String()`. Nullish values are skipped.

## Utility exports

`getByPath` and `harvestStrings` are exported for advanced use:

```tsx
import { getByPath, harvestStrings } from '@quaesitor-textus/core'

// Traverse a dot-notation path
getByPath({ meta: { title: 'T' } }, 'meta.title') // → 'T'
getByPath(obj, '$')                                // → obj itself

// Collect all leaf primitive values as strings
harvestStrings({ name: 'Alice', age: 30 })         // → ['Alice', '30']
harvestStrings(['foo', ['bar']])                    // → ['foo', 'bar']
```

## API

### `<WithSearch>`

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `name` | `string` | derived from `field`/`fields` (e.g. `"author"`, `"title+year"`, `"$"`) | Name of this search entry in the context map. Must be unique within the tree. |
| `field` | `string` | — | Dot-notation path to the field to search (e.g. `"name"`, `"meta.title"`). Use `"$"` for the item itself. |
| `fields` | `string[]` | `["$"]` | Array of dot-notation paths. Mutually exclusive with `field`. Defaults to `["$"]` when neither is given. |
| `options` | `SearchOptions` | — | Tokenisation options (case sensitivity, etc.). |
| `query` | `string` | — | Controlled query value. |
| `onSetQuery` | `(q: string) => void` | — | Called when the query changes (controlled mode). |
| `onReset` | `() => void` | — | Called when the query is cleared. |
| `onChange` | `(old: string, new: string) => void` | — | Called on every query change. Useful for resetting pagination. |

### `<SearchInput>`

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `name` | `string` | auto (single search) or required when multiple | Name of the `WithSearch` entry this input controls. |
| …rest | `InputHTMLAttributes` | — | All other `<input>` props except `value`, `onChange`, and `type`. |

### `useFilterFunction(mode?)`

```ts
function useFilterFunction(mode?: 'AND' | 'OR'): (item: unknown) => boolean
```

Returns a filter predicate over the current context map. Entries with no active patterns are neutral and do not affect the result. `mode` defaults to `'AND'`.

### `useSearchContext(name?)`

```ts
function useSearchContext(name?: string): {
  query: string
  setQuery: (q: string) => void
  patterns: string[]
  hasPatterns: boolean
  reset: () => void
}
```

Looks up the named entry in the context map. When `name` is omitted: if exactly one `WithSearch` is active, returns it; if zero or more than one, throws. Throws if the named entry is not found.

### `<HighlightedText>`

| Prop | Type | Description |
|------|------|-------------|
| `text` | `string \| undefined` | Text to render. |
| `patterns` | `string[]` | Local highlight patterns (in addition to context). |
| `searchNames` | `string \| string[]` | Names of context searches whose patterns to highlight. |
| `all` | `boolean` | Highlight patterns from all context searches. |
| `options` | `SearchOptions` | Tokenisation options. |
| `markStyle` | `CSSProperties` | Style applied to `<mark>` elements. Default, only without `markClassName`: a translucent yellow background, 2px padding and -2px margin. |
| `markClassName` | `string` | Class applied to every `<mark>` element, next to `markStyle`. Default: no class. |

When none of `searchNames`, `all`, or `patterns` is given, highlights from the single active search automatically (no-op when zero or multiple searches are active).

A design system's class for search hits goes in `markClassName`, so the hits follow its looks (light, dark, high contrast) where an inline style cannot. The default style applies only without a class: with `markClassName` and no `markStyle`, the marks get no inline style, and the class decides their whole look. A `markStyle` given explicitly still applies next to the class; being inline, it wins where both set the same property.

```tsx
<HighlightedText text={book.title} searchNames="title" markClassName="my-search-hit" />
```

### `<HighlightedTrimmedText>`

Same props as `HighlightedText` plus `fragmentLength?: number` (default `80`). Trims the text to show only the fragment around the first match.
