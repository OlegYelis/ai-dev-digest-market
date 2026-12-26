import { useEffect, useRef, useState } from 'react'
import type { Catalog, Graph as GraphData } from '../catalog.ts'
import { t } from '../i18n/en.ts'
import { pluginHref } from '../router.ts'

const NODE = { width: 210, height: 44, gapX: 90, gapY: 22 }

// Columns by depth: a plugin always stands to the left of everything it depends on.
function layout({ nodes, edges }: GraphData) {
  const depth = (name: string, path: string[] = []): number =>
    path.includes(name) ? 0 : Math.max(0, ...edges.filter((edge) => edge.from === name).map((edge) => 1 + depth(edge.to, [...path, name])))
  const depths = nodes.map((node) => depth(node.name))
  const last = Math.max(0, ...depths)
  const rows = Array<number>(last + 1).fill(0)
  const placed = nodes.map((node, i) => {
    const column = last - depths[i]
    return { ...node, x: 10 + column * (NODE.width + NODE.gapX), y: 10 + rows[column]++ * (NODE.height + NODE.gapY) }
  })
  const at = new Map(placed.map((node, i) => [node.name, { ...node, column: last - depths[i] }]))
  // An edge that skips columns takes a free row in each of them, so it never runs behind a node.
  const paths = edges.map(({ from, to }) => {
    const start = at.get(from)!
    const end = at.get(to)!
    const middle = NODE.height / 2
    let x = start.x + NODE.width
    let y = start.y + middle
    let d = `M${x} ${y}`
    const curveTo = (nextX: number, nextY: number) => {
      const bend = NODE.gapX / 2
      d += `C${x + bend} ${y} ${nextX - bend} ${nextY} ${nextX} ${nextY}`
    }
    for (let column = start.column + 1; column < end.column; column++) {
      const slotX = 10 + column * (NODE.width + NODE.gapX)
      const slotY = 10 + rows[column]++ * (NODE.height + NODE.gapY) + middle
      curveTo(slotX, slotY)
      x = slotX + NODE.width
      y = slotY
      d += `H${x}`
    }
    curveTo(end.x, end.y + middle)
    return { from, to, d }
  })
  return {
    placed,
    paths,
    width: 20 + (last + 1) * (NODE.width + NODE.gapX) - NODE.gapX,
    height: 20 + Math.max(...rows) * (NODE.height + NODE.gapY) - NODE.gapY,
  }
}

export function Graph({ catalog, focus }: { catalog: Catalog; focus: string | null }) {
  const [zoom, setZoom] = useState(1)
  const focused = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    focused.current?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [focus])

  const { placed, paths, width, height } = layout(catalog.graph)
  const middle = NODE.height / 2
  return (
    <div className="page wide">
      <a className="back" href="#/">{t.backHome}</a>
      <div className="section-head">
        <div>
          <h1>{t.graph}</h1>
          <p className="dim">{t.graphText}</p>
        </div>
        <span className="actions">
          <button type="button" className="btn" aria-label={t.zoomOut} disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.25)}>−</button>
          <button type="button" className="btn" aria-label={t.zoomIn} disabled={zoom >= 2} onClick={() => setZoom(zoom + 0.25)}>+</button>
        </span>
      </div>
      {!placed.length ? <p className="empty">{t.noGraph}</p> : (
        // Panning is plain scrolling, so touch, wheel and keyboard all work.
        <div className="graph" tabIndex={0} role="group" aria-label={t.graph}>
          <svg width={width * zoom} height={height * zoom} viewBox={`0 0 ${width} ${height}`}>
            <defs>
              <marker id="arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8z" /></marker>
            </defs>
            {paths.map(({ from, to, d }) => (
              <path key={`${from}>${to}`} className={focus === from || focus === to ? 'edge focus' : 'edge'} markerEnd="url(#arrow)" d={d} />
            ))}
            {placed.map(({ name, displayName, x, y }) => (
              <a key={name} ref={name === focus ? focused : undefined} href={pluginHref(name)} className={name === focus ? 'node focus' : 'node'}>
                <title>{displayName}</title>
                <rect x={x} y={y} width={NODE.width} height={NODE.height} rx="10" />
                <text x={x + 14} y={y + middle} dominantBaseline="central">
                  {displayName.length > 25 ? `${displayName.slice(0, 24)}…` : displayName}
                </text>
              </a>
            ))}
          </svg>
        </div>
      )}
    </div>
  )
}
