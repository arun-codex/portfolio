/**
 * Lightweight 3D uniform spatial hash grid for fast proximity neighbor queries.
 * Reuses internal bucket arrays between rebuilds to avoid GC churn.
 */
export class SpatialGrid {
  private readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly buckets = new Map<string, number[]>();
  private readonly pool: number[][] = [];

  constructor(cellSize: number) {
    this.cellSize = Math.max(0.25, cellSize);
    this.invCellSize = 1 / this.cellSize;
  }

  private hash(cx: number, cy: number, cz: number): string {
    return `${cx},${cy},${cz}`;
  }

  clear(): void {
    for (const bucket of this.buckets.values()) {
      bucket.length = 0;
      this.pool.push(bucket);
    }
    this.buckets.clear();
  }

  insert(index: number, x: number, y: number, z: number): void {
    const cx = Math.floor(x * this.invCellSize);
    const cy = Math.floor(y * this.invCellSize);
    const cz = Math.floor(z * this.invCellSize);
    const key = this.hash(cx, cy, cz);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = this.pool.pop() ?? [];
      this.buckets.set(key, bucket);
    }
    bucket.push(index);
  }

  queryNearby(x: number, y: number, z: number, out: number[]): number[] {
    out.length = 0;
    const cx = Math.floor(x * this.invCellSize);
    const cy = Math.floor(y * this.invCellSize);
    const cz = Math.floor(z * this.invCellSize);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = this.buckets.get(this.hash(cx + dx, cy + dy, cz + dz));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            out.push(bucket[i]);
          }
        }
      }
    }
    return out;
  }
}
