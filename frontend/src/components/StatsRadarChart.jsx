import {
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from "chart.js";
import { Radar } from "react-chartjs-2";

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

function StatsRadarChart({ profile }) {
  const data = {
    labels: ["Strength", "Intelligence", "Focus", "Discipline", "Energy", "Impulse Control"],
    datasets: [
      {
        label: "Stats",
        data: [
          profile.strength,
          profile.intelligence,
          profile.focus,
          profile.discipline,
          profile.energy,
          profile.impulse_control,
        ],
        borderColor: "#22d3ee",
        backgroundColor: "rgba(34, 211, 238, 0.2)",
      },
    ],
  };

  const options = {
    responsive: true,
    scales: {
      r: {
        angleLines: { color: "rgba(148, 163, 184, 0.25)" },
        grid: { color: "rgba(148, 163, 184, 0.25)" },
        pointLabels: { color: "#cbd5e1" },
        ticks: { color: "#94a3b8", backdropColor: "transparent" },
      },
    },
    plugins: {
      legend: { labels: { color: "#cbd5e1" } },
    },
  };

  return <Radar data={data} options={options} />;
}

export default StatsRadarChart;
