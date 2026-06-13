import { CHUNK_SIZE } from "./constants";
import type { ChunkDefinition, Gid } from "./types";

/**
 * Lit les chunks JSON depuis public/maps/{worldId}/chunks/{cx}_{cy}.json.
 * Si un fichier n'existe pas encore, on retourne un chunk d'herbe vide pour garder le starter jouable.
 *
 * Format supporté pour "data" dans chaque couche :
 *   - Tableau plat  : [gid, gid, gid, ...]              (256 valeurs)
 *   - Grille 2D     : [[gid, ...], [gid, ...], ...]     (16 lignes × 16 colonnes)
 */
export class JsonChunkRepository {
  constructor(private readonly worldId: string) {}

  async getChunk(cx: number, cy: number): Promise<ChunkDefinition> {
    const url = `/maps/${this.worldId}/chunks/${cx}_${cy}.json`;
    const response = await fetch(url);

    // Vite renvoie index.html (status 200) pour les fichiers inexistants → vérifier le Content-Type
    const contentType = response.headers.get("content-type") ?? "";
    if (!response.ok || !contentType.includes("json")) {
      return this.createFallbackChunk(cx, cy);
    }

    const raw = await response.json() as ChunkDefinition;
    return this.normalizeChunk(raw);
  }

  /** Convertit toutes les couches en tableau plat (requis par le renderer). */
  private normalizeChunk(chunk: ChunkDefinition): ChunkDefinition {
    const normalized: ChunkDefinition = { ...chunk, layers: {} };

    for (const [name, layer] of Object.entries(chunk.layers)) {
      normalized.layers[name] = {
        data: this.flattenLayerData(layer.data)
      };
    }

    return normalized;
  }

  /** Accepte un tableau plat OU une grille 2D et retourne toujours un tableau plat. */
  private flattenLayerData(data: Gid[] | Gid[][]): Gid[] {
    if (data.length === 0) return [];
    return Array.isArray(data[0])
      ? (data as Gid[][]).flat()
      : (data as Gid[]);
  }

  private createFallbackChunk(cx: number, cy: number): ChunkDefinition {
    const tileCount = CHUNK_SIZE * CHUNK_SIZE;

    return {
      cx,
      cy,
      layers: {
        ground: {
          data: new Array(tileCount).fill(1)
        },
        details: {
          data: new Array(tileCount).fill(0)
        },
        objects: {
          data: new Array(tileCount).fill(0)
        },
        abovePlayer: {
          data: new Array(tileCount).fill(0)
        },
        collision: {
          data: new Array(tileCount).fill(0)
        }
      },
      events: []
    };
  }
}
