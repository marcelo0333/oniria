/** Ano da previsão anual: a partir de outubro já vendemos o ano seguinte (pico de busca “previsões para 20XX”). */
export function forecastYear(now = new Date()): number {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() >= 9 ? y + 1 : y;
}

export const FORECAST_YEAR = forecastYear();
