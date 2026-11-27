import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, act } from '@testing-library/react'
import { HighlightedTrimmedText } from './HighlightedTrimmedText'
import { WithSearch } from '../context/WithSearch'
import { useSearchContext } from '../context/useSearchContext'

describe('HighlightedTrimmedText', () => {
  it('returns nothing when text is undefined', () => {
    const { container } = render(
      <WithSearch query="hello" onSetQuery={() => {}}>
        <HighlightedTrimmedText text={undefined} all />
      </WithSearch>
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders full text with highlights when text is shorter than fragmentLength', () => {
    const { container } = render(
      <WithSearch query="fox" onSetQuery={() => {}}>
        <span>
          <HighlightedTrimmedText text="The quick brown fox" fragmentLength={80} all />
        </span>
      </WithSearch>
    )
    expect(container.textContent).toBe('The quick brown fox')
    expect(container.querySelector('mark')).not.toBeNull()
  })

  it('renders trimmed text with ellipsis when text exceeds fragmentLength', () => {
    const longText = 'The quick brown fox jumps over the lazy dog and keeps on running through the forest'
    const { container } = render(
      <WithSearch query="lazy" onSetQuery={() => {}}>
        <span>
          <HighlightedTrimmedText text={longText} fragmentLength={40} all />
        </span>
      </WithSearch>
    )
    expect(container.textContent).toContain('…')
    expect(container.querySelector('mark')).not.toBeNull()
    const textWithoutEllipsis = container.textContent!.replace(/…/g, '')
    expect(textWithoutEllipsis.length).toBeLessThanOrEqual(40)
  })

  it('accepts patterns directly, like HighlightedText', () => {
    const { container } = render(
      <HighlightedTrimmedText text="The quick brown fox" patterns={['brown']} />
    )
    expect(container.querySelector('mark')?.textContent).toBe('brown')
  })

  it('trims around a directly-supplied pattern when text exceeds fragmentLength', () => {
    const longText =
      'The quick brown fox jumps over the lazy dog and keeps on running through the forest'
    const { container } = render(
      <HighlightedTrimmedText text={longText} patterns={['lazy']} fragmentLength={40} />
    )
    expect(container.textContent).toContain('…')
    expect(container.querySelector('mark')?.textContent).toBe('lazy')
    const withoutEllipsis = container.textContent!.replace(/…/g, '')
    expect(withoutEllipsis.length).toBeLessThanOrEqual(40)
  })

  it('reads patterns via searchNames prop', () => {
    const { container } = render(
      <WithSearch name="main" query="brown" onSetQuery={() => {}}>
        <span>
          <HighlightedTrimmedText text="The quick brown fox" searchNames="main" />
        </span>
      </WithSearch>
    )
    expect(container.querySelector('mark')?.textContent).toBe('brown')
  })

  it('auto-picks single context entry when neither searchNames nor all is given', async () => {
    const Setter = () => {
      const { setQuery } = useSearchContext()
      React.useEffect(() => { setQuery('fox') }, [setQuery])
      return null
    }
    const { container } = render(
      <WithSearch>
        <Setter />
        <span>
          <HighlightedTrimmedText text="The quick brown fox" />
        </span>
      </WithSearch>
    )
    await act(async () => {})
    expect(container.querySelector('mark')?.textContent).toBe('fox')
  })

  it('puts markClassName on every mark, together with markStyle', () => {
    const { container } = render(
      <HighlightedTrimmedText
        text="The quick brown fox"
        patterns={['quick', 'fox']}
        markClassName="my-hit"
        markStyle={{ background: 'red' }}
      />
    )
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(2)
    for (const mark of marks) {
      expect(mark.className).toBe('my-hit')
      expect(mark.style.background).toBe('red')
      expect(mark.style.padding).toBe('')
    }
  })

  it('puts markClassName on the marks of a trimmed fragment', () => {
    const longText =
      'The quick brown fox jumps over the lazy dog and keeps on running through the forest'
    const { container } = render(
      <WithSearch query="lazy dog" onSetQuery={() => {}}>
        <span>
          <HighlightedTrimmedText text={longText} fragmentLength={40} markClassName="my-hit" all />
        </span>
      </WithSearch>
    )
    expect(container.textContent).toContain('\u2026')
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(2)
    for (const mark of marks) {
      expect(mark.className).toBe('my-hit')
      expect(mark.hasAttribute('style')).toBe(false)
    }
  })

  it('renders marks with no inline style when markClassName is given without markStyle', () => {
    const { container } = render(
      <HighlightedTrimmedText text="The quick brown fox" patterns={['quick', 'fox']} markClassName="my-hit" />
    )
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(2)
    for (const mark of marks) {
      expect(mark.className).toBe('my-hit')
      expect(mark.hasAttribute('style')).toBe(false)
    }
  })

  it('applies the default markStyle when neither markClassName nor markStyle is given', () => {
    const { container } = render(
      <HighlightedTrimmedText text="The quick brown fox" patterns={['quick', 'fox']} />
    )
    const marks = container.querySelectorAll('mark')
    expect(marks).toHaveLength(2)
    for (const mark of marks) {
      expect(mark.hasAttribute('class')).toBe(false)
      expect(mark.style.padding).toBe('2px')
      expect(mark.style.margin).toBe('-2px')
    }
  })
})
