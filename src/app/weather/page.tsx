import { WeatherClient } from "@/components/weather/WeatherClient";
import { getWeatherData } from "@/server/services/weather";

export const dynamic = "force-dynamic";

/**
 * Route Weather Forecast page showing historical monthly averages and the Central Vietnam storm checkpoint.
 */
export default async function WeatherPage() {
  const data = await getWeatherData();
  return <WeatherClient data={data} />;
}
