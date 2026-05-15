import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LogOut, Save, Loader2, Copy, Check, ChevronRight } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { useEffect, useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogout: () => void;
  accountNumber: string;
}

const paddingOptions = [
  { value: 0.5, label: "0.5x" },
  { value: 1, label: "1x" },
  { value: 2, label: "2x" },
];

export function SettingsDialog({
  open,
  onOpenChange,
  onLogout,
  accountNumber,
}: SettingsDialogProps) {
  const { settings } = useSettings();
  const [tempMobilePadding, setTempMobilePadding] = useState(1);
  const [tempDesktopPadding, setTempDesktopPadding] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showAccountId, setShowAccountId] = useState(false);
  const [copied, setCopied] = useState(false);

  const getPaddingValue = (position: number) => {
    switch (position) {
      case 0:
        return 0.5;
      case 1:
        return 1;
      case 2:
        return 2;
      default:
        return 1;
    }
  };

  const getSliderPosition = (padding: number) => {
    if (padding === 0.5) return 0;
    if (padding === 1) return 1;
    if (padding === 2) return 2;
    return 1;
  };

  useEffect(() => {
    if (open) {
      if (settings.mobile_padding) {
        const value = parseFloat(settings.mobile_padding.replace("x", ""));
        setTempMobilePadding(getSliderPosition(value));
      }
      if (settings.desktop_padding) {
        const value = parseFloat(settings.desktop_padding.replace("x", ""));
        setTempDesktopPadding(getSliderPosition(value));
      }
    }
  }, [open, settings]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mobile_padding: `${getPaddingValue(tempMobilePadding)}x`,
          desktop_padding: `${getPaddingValue(tempDesktopPadding)}x`,
        }),
      });
      if (!response.ok) throw new Error("Failed to update settings");

      onOpenChange(false);
      window.location.reload();
    } catch (error) {
      console.error("Error updating settings:", error);
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none border border-border shadow-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm font-medium">settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>mobile padding</Label>
              <Slider
                value={[tempMobilePadding]}
                min={0}
                max={2}
                step={1}
                defaultValue={[1]}
                onValueChange={([value]) => setTempMobilePadding(value)}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                {paddingOptions.map((option) => (
                  <span key={option.value}>{option.label}</span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>desktop padding</Label>
              <Slider
                value={[tempDesktopPadding]}
                min={0}
                max={2}
                step={1}
                defaultValue={[1]}
                onValueChange={([value]) => setTempDesktopPadding(value)}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                {paddingOptions.map((option) => (
                  <span key={option.value}>{option.label}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              className="w-full justify-start"
              onClick={handleSave}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              save settings
            </Button>

            <div className="h-[1px] bg-border w-full my-4" />

            <div className="mt-2 mb-1.5">
              <button
                onClick={() => setShowAccountId(!showAccountId)}
                className={cn(
                  "w-full cursor-pointer flex items-center justify-between text-sm text-muted-foreground hover:text-foreground",
                  showAccountId && "text-foreground"
                )}
              >
                <span>account id</span>
                <ChevronRight
                  className={cn("h-4 w-4 ", showAccountId && "rotate-90")}
                />
              </button>

              <div
                className={cn(
                  "grid",
                  showAccountId ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                )}
              >
                <div className="overflow-hidden">
                  <div className="flex items-center p-3 bg-border/50 relative mt-2">
                    <p className="text-lg text-foreground flex-1 text-center">
                      {accountNumber.match(/.{1,4}/g)?.join(" ")}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={async () => {
                        await navigator.clipboard.writeText(accountNumber);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 500);
                      }}
                      className="shrink-0 absolute right-2"
                    >
                      {copied ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="h-[1px] bg-border w-full my-4" />

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={onLogout}
            >
              <LogOut className="h-4 w-4" />
              logout
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
