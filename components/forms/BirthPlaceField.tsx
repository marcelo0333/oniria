"use client";

import { useState, useTransition } from "react";
import { Field } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import type { Place } from "@/lib/geocode";

export type PlaceValue = { label: string; lat: string; lon: string; tz: string };

type Props = {
  initial?: PlaceValue;
  /** server action que busca cidades (com ou sem login) */
  search: (query: string) => Promise<Place[]>;
  error?: string[];
  /** prefixo dos nomes dos campos enviados no formulário (ex.: "birth" gera birthPlace, birthLat…) */
  namePrefix?: string;
};

const EMPTY: PlaceValue = { label: "", lat: "", lon: "", tz: "" };

/**
 * Cidade de nascimento com busca: a pessoa digita, busca e escolhe; o formulário recebe
 * o nome da cidade e, escondidos, latitude, longitude e fuso (necessários para ascendente e casas).
 */
export default function BirthPlaceField({ initial = EMPTY, search, error, namePrefix = "birth" }: Props) {
  const [place, setPlace] = useState(initial);
  const [results, setResults] = useState<Place[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, startSearch] = useTransition();

  const runSearch = () =>
    startSearch(async () => {
      setResults(await search(place.label));
      setSearched(true);
    });

  const choose = (r: Place) => {
    setPlace({ label: r.label, lat: String(r.latitude), lon: String(r.longitude), tz: r.timezone });
    setResults([]);
  };

  const hint = place.lat ? `Coordenadas e fuso definidos (${place.tz}).` : "Busque e escolha a cidade para calcular o ascendente.";

  return (
    <div className="space-y-2">
      <Field label="Cidade de nascimento" htmlFor={`${namePrefix}Place`} error={error} hint={hint}>
        <div className="flex gap-2">
          <input
            id={`${namePrefix}Place`}
            className="field min-w-0 flex-1"
            name={`${namePrefix}Place`}
            value={place.label}
            onChange={(e) => setPlace({ ...EMPTY, label: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                runSearch();
              }
            }}
            placeholder="Ex.: São Paulo, Brasil"
            aria-invalid={!!error}
          />
          <Button type="button" variant="outline" disabled={searching || place.label.trim().length < 3} onClick={runSearch}>
            {searching ? "Buscando…" : "Buscar"}
          </Button>
        </div>
      </Field>

      {results.length > 0 && (
        <ul className="appear divide-y divide-white/5 rounded-xl border border-white/10 bg-[#151a36] text-sm">
          {results.map((r) => (
            <li key={`${r.latitude}${r.longitude}`}>
              <button type="button" className="w-full px-4 py-2 text-left text-zinc-200 hover:bg-white/10" onClick={() => choose(r)}>
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {searched && results.length === 0 && !place.lat && <p className="appear text-sm text-zinc-400">Nenhuma cidade encontrada. Tente outro nome.</p>}

      <input type="hidden" name={`${namePrefix}Lat`} value={place.lat} />
      <input type="hidden" name={`${namePrefix}Lon`} value={place.lon} />
      <input type="hidden" name={`${namePrefix}Tz`} value={place.tz} />
    </div>
  );
}
