type Point = [longitude: number, latitude: number]
type Land = Point[][][]
type Plot = {
  x: number; y: number; width: number; height: number
  west: number; east: number; south: number; north: number
}

export const worldMapSize = { width: 1500, height: 610 }

const world: Plot = { x: 36, y: 44, width: 1024, height: 512, west: -180, east: 180, south: -90, north: 90 }
const nordicInset: Plot = { x: 1090, y: 44, width: 374, height: 512, west: 8, east: 30, south: 54, north: 71 }
const swedishPlaces = [
  { name: 'Gällivare', location: [20.66, 67.13], labelSide: -1 },
  { name: 'Kalix', location: [23.16, 65.85], labelSide: 1 },
  { name: 'Åre', location: [13.08, 63.40], labelSide: 1 },
  { name: 'Stockholm', location: [18.07, 59.33], labelSide: 1 },
  { name: 'Linköping', location: [15.62, 58.41], labelSide: -1 },
] satisfies { name: string; location: Point; labelSide: -1 | 1 }[]
const perth: Point = [115.86, -31.95]

function project(plot: Plot, [longitude, latitude]: Point) {
  return {
    x: plot.x + plot.width * (longitude - plot.west) / (plot.east - plot.west),
    y: plot.y + plot.height * (plot.north - latitude) / (plot.north - plot.south),
  }
}

function drawLand(ctx: CanvasRenderingContext2D, plot: Plot, land: Land, interval: number) {
  const { x, y, width, height, west, east, south, north } = plot
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, width, height)
  ctx.clip()
  ctx.fillStyle = '#dfe9e6'
  ctx.fillRect(x, y, width, height)

  ctx.strokeStyle = '#b7cdca'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let longitude = Math.ceil(west / interval) * interval; longitude < east; longitude += interval) {
    const line = project(plot, [longitude, 0]).x
    ctx.moveTo(line, y)
    ctx.lineTo(line, y + height)
  }
  for (let latitude = Math.ceil(south / interval) * interval; latitude < north; latitude += interval) {
    const line = project(plot, [0, latitude]).y
    ctx.moveTo(x, line)
    ctx.lineTo(x + width, line)
  }
  ctx.stroke()

  ctx.beginPath()
  for (const polygon of land) {
    for (const ring of polygon) {
      const longitudes = ring.map(([longitude]) => longitude)
      const westEdge = Math.min(...longitudes)
      const eastEdge = Math.max(...longitudes)
      for (const offset of [-360, 0, 360]) {
        if (eastEdge + offset < west || westEdge + offset > east) continue
        ring.forEach(([longitude, latitude], index) => {
          const { x, y } = project(plot, [longitude + offset, latitude])
          if (index === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.closePath()
      }
    }
  }
  ctx.fillStyle = '#c9ae80'
  ctx.fill('evenodd')
  ctx.strokeStyle = '#9b8665'
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = '#947e60'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, width, height)
}

function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-0.2, -0.5, -0.85, -0.95, -0.85, -1.55)
  ctx.bezierCurveTo(-0.85, -2.72, 0.85, -2.72, 0.85, -1.55)
  ctx.bezierCurveTo(0.85, -0.95, 0.2, -0.5, 0, 0)
  ctx.fillStyle = '#9d422d'
  ctx.fill()
  ctx.strokeStyle = '#fff4db'
  ctx.lineWidth = 0.15
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, -1.55, 0.28, 0, Math.PI * 2)
  ctx.fillStyle = '#fff4db'
  ctx.fill()
  ctx.restore()
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, side: -1 | 1) {
  ctx.font = 'bold 24px Georgia'
  ctx.textAlign = side === 1 ? 'left' : 'right'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#f6edda'
  ctx.lineWidth = 5
  ctx.strokeText(text, x + side * 14, y - 10)
  ctx.fillStyle = '#263d39'
  ctx.fillText(text, x + side * 14, y - 10)
}

export function paintWorldMap(ctx: CanvasRenderingContext2D, land: Land = []) {
  ctx.fillStyle = '#f6edda'
  ctx.fillRect(0, 0, worldMapSize.width, worldMapSize.height)
  drawLand(ctx, world, land, 30)
  drawLand(ctx, nordicInset, land, 5)

  const northWest = project(world, [nordicInset.west, nordicInset.north])
  const southEast = project(world, [nordicInset.east, nordicInset.south])
  ctx.strokeStyle = '#9d422d'
  ctx.lineWidth = 1.7
  ctx.strokeRect(northWest.x, northWest.y, southEast.x - northWest.x, southEast.y - northWest.y)
  for (const place of swedishPlaces) {
    const overview = project(world, place.location)
    drawPin(ctx, overview.x, overview.y, 3.5)
    const detail = project(nordicInset, place.location)
    drawPin(ctx, detail.x, detail.y, 10)
    label(ctx, place.name, detail.x, detail.y, place.labelSide)
  }
  const australia = project(world, perth)
  drawPin(ctx, australia.x, australia.y, 10)
  label(ctx, 'Perth', australia.x, australia.y, 1)

  ctx.fillStyle = '#655747'
  ctx.font = '16px system-ui'
  ctx.textAlign = 'right'
  ctx.fillText('Natural Earth', worldMapSize.width - 36, 583)
}

export async function loadWorldLand(signal: AbortSignal): Promise<Land> {
  const response = await fetch('/hemmet/world-land.json', { signal })
  if (!response.ok) throw new Error('World map could not be loaded')
  const data: { polygons: Land } = await response.json()
  return data.polygons.map(polygon => polygon.map(ring => {
    let previous = ring[0][0]
    // Keep segments across the date line short so the coastline doesn't cross the entire print.
    const outline = ring.map(([longitude, latitude]): Point => {
      const continuous = longitude + 360 * Math.round((previous - longitude) / 360)
      previous = continuous
      return [continuous, latitude]
    })
    const [first, latitude] = outline[0]
    if (Math.abs(previous - first) >= 359) {
      const pole = latitude < 0 ? -90 : 90
      outline.push([previous, pole], [first, pole])
    }
    return outline
  }))
}
