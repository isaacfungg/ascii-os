import { AsciiStatus } from "~/shell/AsciiUI";

export default function Battery() {
  const battery = useBattery();
  if (!battery) return null;
  const { level, charging } = battery;
  const percent = Math.round(level * 100);

  return (
    <span className="os-battery" title={charging ? "Battery charging" : "Battery level"}>
      <AsciiStatus>
        <span
          className={`os-icon ${charging ? "i-lucide:battery-charging" : "i-lucide:battery-medium"}`}
          aria-hidden="true"
        />
        <span>{percent}%</span>
      </AsciiStatus>
    </span>
  );
}
