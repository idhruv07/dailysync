import WidgetContainer from "../WidgetContainer";
import { calculateUserScore } from "@/utils/scoring";
import { Trophy } from "lucide-react";

export default function ScoreCard({ tasks }) {
  const scoreData = calculateUserScore(tasks, []);
  
  return (
    <WidgetContainer title="Performance Score">
      <div className="flex flex-col h-full items-center justify-center p-4">
        <Trophy className="h-12 w-12 text-amber-500 mb-2 opacity-80" />
        <div className="text-4xl font-bold text-blue-600 mb-1">{scoreData.score}</div>
        <div className="text-sm font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full mt-1">Grade {scoreData.grade}</div>
      </div>
    </WidgetContainer>
  );
}
