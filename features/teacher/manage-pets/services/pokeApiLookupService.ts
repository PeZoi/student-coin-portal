import { extractPetSpriteId, PetElementEnum } from "@/constants";
import type { PetElement, PetEvolutionCount, PetEvolutionStage } from "../types";

const POKEAPI_BASE_URL = "https://pokeapi.co/api/v2";

interface PokeApiTypeEntry {
  slot: number;
  type: {
    name: string;
  };
}

interface PokeApiPokemonResponse {
  id: number;
  name: string;
  types: PokeApiTypeEntry[];
  species: {
    name: string;
    url: string;
  };
}

interface PokeApiSpeciesResponse {
  evolution_chain?: {
    url: string;
  };
}

interface PokeApiChainLink {
  species: {
    name: string;
    url: string;
  };
  evolves_to: PokeApiChainLink[];
}

interface PokeApiEvolutionChainResponse {
  chain: PokeApiChainLink;
}

export interface PokeApiLookupResult {
  name: string;
  element: PetElement;
  evolutionStages: PetEvolutionCount;
  evolutions: PetEvolutionStage[];
  chainLength: number;
}

const POKEAPI_TYPE_TO_ELEMENT: Record<string, PetElement> = {
  grass: PetElementEnum.GRASS,
  bug: PetElementEnum.GRASS,
  fire: PetElementEnum.FIRE,
  water: PetElementEnum.WATER,
  ice: PetElementEnum.WATER,
  electric: PetElementEnum.ELECTRIC,
  fighting: PetElementEnum.FIGHTING,
  rock: PetElementEnum.FIGHTING,
  ground: PetElementEnum.FIGHTING,
  normal: PetElementEnum.NORMAL,
};

function formatPokemonName(rawName: string): string {
  return rawName
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function extractSpeciesIdFromUrl(url: string): number {
  const match = url.match(/\/pokemon-species\/(\d+)\/?$/i);
  if (match?.[1]) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

function normalizeLookupQuery(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Nếu người dùng dán link ảnh PokeAPI thì lấy thẳng ID số
  if (trimmed.includes("/")) {
    const extractedId = extractPetSpriteId(trimmed);
    if (extractedId) return extractedId;
  }

  return trimmed
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

function mapPokemonElement(types: PokeApiTypeEntry[]): PetElement {
  const sorted = [...types].sort((a, b) => a.slot - b.slot);
  for (const entry of sorted) {
    const mapped = POKEAPI_TYPE_TO_ELEMENT[entry.type.name.toLowerCase()];
    if (mapped) return mapped;
  }
  return PetElementEnum.NORMAL;
}

function flattenEvolutionChain(
  node: PokeApiChainLink,
  targetName: string
): Array<{ spriteId: number; name: string }> {
  const result: Array<{ spriteId: number; name: string }> = [];
  let current: PokeApiChainLink | undefined = node;

  while (current && result.length < 3) {
    const spriteId = extractSpeciesIdFromUrl(current.species.url);
    if (spriteId > 0) {
      result.push({
        spriteId,
        name: formatPokemonName(current.species.name),
      });
    }

    if (current.evolves_to.length === 0) break;

    // Nếu Pokémon có nhiều nhánh tiến hóa (vd Eevee), ưu tiên nhánh chứa tên đang tra cứu
    const matchedBranch: PokeApiChainLink | undefined = current.evolves_to.find(
      (branch: PokeApiChainLink) =>
        branch.species.name.toLowerCase() === targetName ||
        branch.evolves_to.some(
          (sub: PokeApiChainLink) => sub.species.name.toLowerCase() === targetName
        )
    );
    current = matchedBranch ?? current.evolves_to[0];
  }

  return result;
}

/**
 * Tra cứu nhanh thông tin Pokémon trực tiếp từ PokéAPI (miễn phí, tốc độ cao):
 * - Nhận vào tên tiếng Anh (vd: "machop", "pikachu"), số ID (vd: "66"), hoặc link ảnh PokeAPI
 * - Tự động lấy tên từng cấp, Sprite ID các cấp tiến hóa (1/2/3 cấp) và ánh xạ Hệ nguyên tố
 */
export async function lookupPokemonFromPokeApi(
  rawQuery: string
): Promise<PokeApiLookupResult> {
  const query = normalizeLookupQuery(rawQuery);
  if (!query) {
    throw new Error("Vui lòng nhập tên tiếng Anh hoặc ID Pokémon (ví dụ: machop hoặc 66).");
  }

  const pokemonRes = await fetch(`${POKEAPI_BASE_URL}/pokemon/${encodeURIComponent(query)}`);
  if (pokemonRes.status === 404) {
    throw new Error(`Không tìm thấy Pokémon "${rawQuery.trim()}" trên PokéAPI.`);
  }
  if (!pokemonRes.ok) {
    throw new Error("Không thể kết nối tới PokéAPI lúc này. Vui lòng thử lại.");
  }

  const pokemon = (await pokemonRes.json()) as PokeApiPokemonResponse;
  const element = mapPokemonElement(pokemon.types ?? []);
  const fallbackStage = {
    spriteId: pokemon.id,
    name: formatPokemonName(pokemon.species?.name || pokemon.name),
  };

  let chainEntries: Array<{ spriteId: number; name: string }> = [fallbackStage];

  if (pokemon.species?.url) {
    try {
      const speciesRes = await fetch(pokemon.species.url);
      if (speciesRes.ok) {
        const species = (await speciesRes.json()) as PokeApiSpeciesResponse;
        const chainUrl = species.evolution_chain?.url;
        if (chainUrl) {
          const chainRes = await fetch(chainUrl);
          if (chainRes.ok) {
            const chainData =
              (await chainRes.json()) as PokeApiEvolutionChainResponse;
            const parsedChain = flattenEvolutionChain(
              chainData.chain,
              (pokemon.species.name || pokemon.name).toLowerCase()
            );
            if (parsedChain.length > 0) {
              chainEntries = parsedChain;
            }
          }
        }
      }
    } catch {
      // Nếu lỗi tải chuỗi tiến hóa, vẫn giữ tối thiểu Pokémon vừa tra cứu
    }
  }

  const chainLength = chainEntries.length;
  const evolutionStages: PetEvolutionCount =
    chainLength >= 3 ? 3 : chainLength === 2 ? 2 : 1;

  const evolutions: PetEvolutionStage[] = [0, 1, 2].map((idx) => {
    const entry = chainEntries[idx];
    if (entry) {
      return {
        spriteId: entry.spriteId,
        name: entry.name,
        stage: (idx + 1) as 1 | 2 | 3,
      };
    }
    // Với Pokémon chỉ có 1 cấp gốc (không tiến hóa), tạm giữ cùng Sprite ID để form hợp lệ
    return {
      spriteId: fallbackStage.spriteId,
      name: idx === 0 ? fallbackStage.name : "",
      stage: (idx + 1) as 1 | 2 | 3,
    };
  });

  return {
    name: evolutions[0].name,
    element,
    evolutionStages,
    evolutions,
    chainLength,
  };
}
