// Adapted from https://github.com/streamich/react-use/blob/master/src/useBattery.ts
interface BatteryManager extends EventTarget {
  readonly level: number;
  readonly charging: boolean;
}

interface BatteryNavigator extends Navigator {
  getBattery?: () => Promise<BatteryManager>;
}

export function useBattery() {
  const [reading, setReading] = useState<{ level: number; charging: boolean }>();

  useEffect(() => {
    const device: BatteryNavigator = navigator;
    let mounted = true;
    let battery: BatteryManager | undefined;
    const update = () => {
      if (
        battery &&
        Number.isFinite(battery.level) &&
        battery.level >= 0 &&
        battery.level <= 1
      )
        setReading({ level: battery.level, charging: battery.charging });
      else setReading(undefined);
    };
    async function connect() {
      try {
        const result = await device.getBattery?.();
        if (!mounted || !result) return;
        battery = result;
        battery.addEventListener("levelchange", update);
        battery.addEventListener("chargingchange", update);
        update();
      } catch {
        // The browser may decline to expose battery information.
      }
    }
    void connect();
    return () => {
      mounted = false;
      battery?.removeEventListener("levelchange", update);
      battery?.removeEventListener("chargingchange", update);
    };
  }, []);

  return reading;
}
