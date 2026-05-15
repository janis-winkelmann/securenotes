import { useState, useEffect, useCallback } from "react";

interface Settings {
  mobile_padding: string;
  desktop_padding: string;
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>({
    mobile_padding: "1x",
    desktop_padding: "1x",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/settings");
      if (!response.ok) throw new Error("Failed to fetch settings");
      const data = await response.json();
      setSettings(data);
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = useCallback((newSettings: Partial<Settings>) => {
    setSettings((prev) => ({
      ...prev,
      ...newSettings,
    }));
  }, []);

  const getPaddingValue = useCallback(
    (value: string, isMobile: boolean = false) => {
      const multiplier = parseFloat(value.replace("x", ""));
      if (isMobile) {
        if (multiplier === 2) return "3.5rem";
        if (multiplier === 1) return "2rem";
        if (multiplier === 0.5) return "1rem";
        return "2rem";
      }

      if (multiplier === 2) return "12rem";
      if (multiplier === 1) return "8rem";
      if (multiplier === 0.5) return "2rem";
      return "4rem";
    },
    []
  );

  const getPadding = useCallback(
    (isMobile: boolean = false) => {
      const value = isMobile
        ? settings.mobile_padding
        : settings.desktop_padding;
      return getPaddingValue(value, isMobile);
    },
    [settings.mobile_padding, settings.desktop_padding, getPaddingValue]
  );

  return {
    settings,
    loading,
    getPadding,
    updateSettings,
  };
}
